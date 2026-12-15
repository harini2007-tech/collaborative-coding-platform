from flask import Flask,request,jsonify
from flask_cors import CORS
from flask_socketio import SocketIO,join_room as socketio_join_room,emit
from db import get_connection
import bcrypt
import string
import random
import docker
import tempfile
import os
import redis
import requests
from dotenv import load_dotenv

load_dotenv()
app = Flask(__name__)
CORS(app)
socketio = SocketIO(app, cors_allowed_origins="*")
redis_client = redis.Redis(
    host=os.getenv("REDIS_HOST"),
    port=int(os.getenv("REDIS_PORT")),
    decode_responses=True
)
def wait_for_container(container):

    try:
        result = container.wait(timeout=5)

        output = container.logs().decode(
            "utf-8",
            errors="replace"
        )

        if result["StatusCode"] == 0:
            status = "Completed"
        else:
            status = "Failed"

        return status, output
    except requests.exceptions.ConnectionError:

        print("Execution timed out!")

        try:
            container.kill()
        except docker.errors.DockerException:
            pass

        try:
            output = container.logs().decode(
                "utf-8",
                errors="replace"
            )
        except docker.errors.DockerException:
            output = "Execution timed out."

        return "Timed Out", output

    finally:

        try:
            container.remove(force=True)

        except docker.errors.NotFound:
            pass
        except docker.errors.DockerException as error:
            print("Container cleanup error:", error)
def clear_stale_presence():

    patterns = [
        "room:*:online_users",
        "room:*:usernames",
        "room:*:user:*:sockets",
        "socket:*"
    ]

    for pattern in patterns:

        keys = list(redis_client.scan_iter(match=pattern))

        if keys:
            redis_client.delete(*keys)

    print("Stale Redis presence data cleared!")
docker_client = docker.from_env()
@app.route("/")
def home():
    return "Collaborative Coding Platform Backend!"
@app.route("/login", methods=["POST"])
def login():
    data=request.get_json()
    email=data["email"]
    password=data["password"]
    connection=get_connection()
    cursor=connection.cursor()
    cursor.execute("""SELECT id,username,password FROM users WHERE email=%s""",(email,))
    user = cursor.fetchone()
    cursor.close()
    connection.close()
    if user is None:
        return jsonify({
            "message": "Invalid email or password"
        }),401
    user_id = user[0]
    username = user[1]
    stored_password = user[2]
    if bcrypt.checkpw(password.encode("utf-8"),stored_password.encode("utf-8")):
        return jsonify({
            "message": "Login successful!",
            "user_id": user_id,
            "username": username

        })
    return jsonify({
        "message": "Invalid email or password"
    }), 401
@app.route("/register",methods=["POST"])
def register():
    data=request.get_json()
    username = data["username"]
    email = data["email"]
    password = data["password"]
    hashed_password = bcrypt.hashpw(
        password.encode("utf-8"),
        bcrypt.gensalt()
    )
    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute(
        """
        INSERT INTO users (username, email, password)
        VALUES (%s, %s, %s)
        """,
        (username, email, hashed_password.decode("utf-8"))
    )
    connection.commit()
    cursor.close()
    connection.close()
    return jsonify({
        "message": "User registered successfully!"
    })
@app.route("/problems", methods=["GET"])
def get_problems():
    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute(
        """
        SELECT id, title, description, difficulty
        FROM problems
        ORDER BY id
        """
    )

    problems = cursor.fetchall()

    cursor.close()
    connection.close()

    return jsonify(problems)
@app.route("/problems/<int:problem_id>",methods=["GET"])
def get_problem(problem_id):
    connection=get_connection()
    cursor=connection.cursor()
    cursor.execute("""SELECT id, title, description, difficulty
        FROM problems
        WHERE id = %s""",(problem_id,))
    problem=cursor.fetchone()
    cursor.close()
    connection.close()
    if problem is None:
        return jsonify({
            "message": "Problem not found"
        }), 404
    return jsonify({
        "id": problem[0],
        "title": problem[1],
        "description": problem[2],
        "difficulty": problem[3]
    })
@app.route("/problems/<int:problem_id>/test-cases",methods=["GET"])
def get_test_cases(problem_id):
    connection=get_connection()
    cursor=connection.cursor()
    cursor.execute("""SELECT id, input, expected_output
        FROM test_cases
        WHERE problem_id = %s
        ORDER BY id""",(problem_id,))
    test_cases=cursor.fetchall()
    cursor.close()
    connection.close()
    return jsonify(test_cases)
@app.route("/rooms", methods=["POST"])
def create_room():
    data = request.get_json()

    problem_id = data["problem_id"]
    user_id = data["user_id"]

    room_code = generate_room_code()

    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute(
        """
        INSERT INTO rooms (room_code, problem_id, created_by)
        VALUES (%s, %s, %s)
        RETURNING id
        """,
        (room_code, problem_id, user_id)
    )

    room_id = cursor.fetchone()[0]

    cursor.execute(
        """
        INSERT INTO room_members (room_id, user_id)
        VALUES (%s, %s)
        """,
        (room_id, user_id)
    )

    connection.commit()

    cursor.close()
    connection.close()

    return jsonify({
        "message": "Room created successfully!",
        "room_id": room_id,
        "room_code": room_code,
        "problem_id": problem_id
    })
def generate_room_code():
    characters=string.ascii_uppercase+string.digits
    return "".join(random.choices(characters,k=6))
@app.route("/rooms/join",methods=["POST"])
def join_room():
    data = request.get_json()

    room_code = data["room_code"]
    user_id = data["user_id"]
    connection=get_connection()
    cursor=connection.cursor()
    cursor.execute("""SELECT id,problem_id FROM rooms WHERE room_code = %s""",(room_code,))
    room=cursor.fetchone()
    if room is None:
        cursor.close()
        connection.close()
        return jsonify({
            "message": "Room not found"
        }), 404
    room_id=room[0]
    problem_id=room[1]
    cursor.execute(        """
        INSERT INTO room_members (room_id, user_id)
        VALUES (%s, %s)
        ON CONFLICT (room_id, user_id) DO NOTHING
        """,(room_id,user_id))
    connection.commit()
    cursor.close()
    connection.close()

    return jsonify({
        "message": "Joined room successfully!",
        "room_id": room_id,
        "problem_id": problem_id
    })
@app.route("/rooms/<int:room_id>",methods=["GET"])
def get_room_details(room_id):
    connection=get_connection()
    cursor=connection.cursor()
    cursor.execute("""SELECT rooms.id, rooms.room_code,
               problems.title, rooms.created_by
        FROM rooms
        LEFT JOIN problems
        ON rooms.problem_id = problems.id
        WHERE rooms.id = %s""",(room_id,))
    room = cursor.fetchone()

    cursor.close()
    connection.close()

    if room is None:
        return jsonify({"message": "Room not found"}), 404

    return jsonify({
        "room_id": room[0],
        "room_code": room[1],
        "problem_title": room[2],
        "created_by": room[3]
    })
@app.route("/rooms/<int:room_id>/members", methods=["GET"])
def get_room_members(room_id):
    connection=get_connection()
    cursor=connection.cursor()
    cursor.execute("""SELECT users.id,users.username FROM room_members JOIN users ON room_members.user_id = users.id WHERE room_members.room_id = %s""",(room_id,))
    members=cursor.fetchall()
    cursor.close()
    connection.close()
    return jsonify([
        {
            "user_id": member[0],
            "username": member[1]
        }
        for member in members
    ])

@app.route("/submissions", methods=["POST"])
def create_submission():
    data = request.get_json()

    user_id = data["user_id"]
    problem_id = data["problem_id"]
    language = data["language"]
    code = data["code"]
    room_id = data["room_id"]
    connection = get_connection()
    cursor = connection.cursor()
    cursor.execute(
        """
        INSERT INTO submissions
            (user_id, problem_id, room_id, language, code, status)
        VALUES (%s, %s, %s, %s, %s, %s)
        RETURNING id
        """,
        (
            user_id,
            problem_id,
            room_id,
            language,
            code,
            "Pending"
        )
    )

    submission_id = cursor.fetchone()[0]

    connection.commit()
    cursor.close()
    connection.close()

    return jsonify({
        "message": "Code submitted successfully!",
        "submission_id": submission_id,
        "status": "Pending"
    }), 201
@app.route("/run", methods=["POST"])
def run_code():
    data = request.get_json(silent=True)
    error = validate_execution_data(data)
    if error:
        return jsonify({"message": error}), 400
    user_id = data["user_id"]
    problem_id = data["problem_id"]
    room_id = data["room_id"]
    language = data["language"]
    code = data["code"]

    if language != "python":
        return jsonify({
            "message": "Currently only Python execution is supported."
        }), 400
    try:
        container = docker_client.containers.run(
            "python:3.12",
            ["python", "-c", code],
            detach=True,
            mem_limit="128m",
            nano_cpus=500000000,
            network_disabled=True
        )

        status, output = wait_for_container(container)

    except docker.errors.DockerException as error:

        print("Docker error:", error)

        return jsonify({
            "message": "Docker execution failed."
        }), 500

    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute(
        """
        INSERT INTO submissions
            (user_id, problem_id, room_id, language, code, status, output)
        VALUES (%s, %s, %s, %s, %s, %s, %s)
        RETURNING id
        """,
        (
            user_id,
            problem_id,
            room_id,
            language,
            code,
            status,
            output
        )
    )

    submission_id = cursor.fetchone()[0]

    connection.commit()
    cursor.close()
    connection.close()

    return jsonify({
        "message": "Code executed finished!",
        "submission_id": submission_id,
        "status": status,
        "output": output
    }), 201
def validate_execution_data(data):

    if not isinstance(data, dict):
        return "Invalid request body."

    required_fields = [
        "user_id",
        "problem_id",
        "room_id",
        "language",
        "code"
    ]

    for field in required_fields:
        if field not in data:
            return f"Missing field: {field}"

    for field in ["user_id", "problem_id", "room_id"]:
        value = data[field]

        if isinstance(value, bool) or not isinstance(value, int) or value <= 0:
            return f"Invalid {field}."

    if data["language"] != "python":
        return "Currently only Python execution is supported."

    code = data["code"]

    if not isinstance(code, str) or not code.strip():
        return "Code cannot be empty."

    if len(code.encode("utf-8")) > 50 * 1024:
        return "Code size exceeds the 50 KB limit."

    return None
@app.route("/run-tests", methods=["POST"])
def run_tests():

    data = request.get_json()

    problem_id = data["problem_id"]
    code = data["code"]

    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute(
        """
        SELECT id, input, expected_output
        FROM test_cases
        WHERE problem_id = %s
        ORDER BY id
        """,
        (problem_id,)
    )

    test_cases = cursor.fetchall()

    cursor.close()
    connection.close()

    results = []

    for test_case in test_cases:

        test_case_id = test_case[0]
        test_input = test_case[1]
        expected_output = test_case[2]

        actual_output = run_code_in_docker(
            code,
            test_input
        )

        if actual_output.strip() == expected_output.strip():
            status = "Passed"
        else:
            status = "Failed"

        results.append({
            "test_case_id": test_case_id,
            "input": test_input,
            "expected_output": expected_output,
            "actual_output": actual_output,
            "status": status
        })

    return jsonify(results)
def run_code_in_docker(code, test_input):

    with tempfile.TemporaryDirectory() as temp_dir:

        code_path = os.path.join(temp_dir, "program.py")
        input_path = os.path.join(temp_dir, "input.txt")

        with open(code_path, "w") as file:
            file.write(code)

        with open(input_path, "w") as file:
            file.write(test_input)

        container = docker_client.containers.run(
            "python:3.12",
            "sh -c 'python /workspace/program.py < /workspace/input.txt'",
            volumes={
                temp_dir: {
                    "bind": "/workspace",
                    "mode": "ro"
                }
            },
            detach=True,
            mem_limit="128m",
            nano_cpus=500000000,
            network_disabled=True
        )
        status, output = wait_for_container(container)

        if status == "Timed Out":
            return "Execution timed out."
        return output
@socketio.on("connect")
def handle_connect():
    print("A user connected!")
@socketio.on("join_room")
def handle_join_room(data):

    room_id = str(data["room_id"])
    user_id = str(data["user_id"])

    connection = get_connection()
    cursor = connection.cursor()

    cursor.execute(
        "SELECT username FROM users WHERE id = %s",
        (user_id,)
    )

    result = cursor.fetchone()

    cursor.close()
    connection.close()

    if result is None:
        return

    username = result[0]

    # Redis keys
    online_users_key = f"room:{room_id}:online_users"
    usernames_key = f"room:{room_id}:usernames"
    user_sockets_key = f"room:{room_id}:user:{user_id}:sockets"
    socket_key = f"socket:{request.sid}"

    # Check whether this user is already online
    already_online = redis_client.sismember(
        online_users_key,
        user_id
    )

    # Join the Socket.IO room
    socketio_join_room(room_id)

    # Store this browser connection in Redis
    redis_client.hset(
        socket_key,
        mapping={
            "room_id": room_id,
            "user_id": user_id,
            "username": username
        }
    )

    # Track all connections belonging to this user
    redis_client.sadd(user_sockets_key, request.sid)

    # Track the unique online user
    redis_client.sadd(online_users_key, user_id)

    # Store username for displaying online members
    redis_client.hset(usernames_key, user_id, username)

    # Get all unique online members
    stored_members = redis_client.hgetall(usernames_key)

    online_members = [
        {
            "user_id": int(member_id),
            "username": member_username
        }
        for member_id, member_username in stored_members.items()
    ]

    # Send online members to the newly connected user
    emit("online_members", online_members)

    # Notify other members only if this is a new online user
    if not already_online:

        socketio.emit(
            "member_joined",
            {
                "user_id": int(user_id),
                "username": username
            },
            to=room_id,
            include_self=False
        )

    emit("room_joined", {
        "room_id": int(room_id)
    })
@socketio.on("code_change")
def handle_code_change(data):
    room_id = data["room_id"]
    code = data["code"]
    print(f"Code changed in room {room_id}")
    socketio.emit(
        "receive_code",
        {"code": code},
        to=str(room_id),
        include_self=False
    )
@socketio.on("disconnect")
def handle_disconnect():
    print("DISCONNECT EVENT TRIGGERED:", request.sid)
    socket_key = f"socket:{request.sid}"

    # Get the disconnected user's information
    user = redis_client.hgetall(socket_key)

    if not user:
        return

    room_id = user["room_id"]
    user_id = user["user_id"]
    username = user["username"]

    # Remove this browser connection
    redis_client.delete(socket_key)

    user_sockets_key = f"room:{room_id}:user:{user_id}:sockets"
    online_users_key = f"room:{room_id}:online_users"
    usernames_key = f"room:{room_id}:usernames"

    # Remove this socket from the user's connections
    redis_client.srem(user_sockets_key, request.sid)

    # Check whether the user has any other active connections
    remaining_connections = redis_client.scard(user_sockets_key)

    if remaining_connections == 0:

        # User is completely offline
        redis_client.delete(user_sockets_key)

        redis_client.srem(online_users_key, user_id)

        redis_client.hdel(usernames_key, user_id)

        print(f"{username} left room {room_id}")

        socketio.emit(
            "member_left",
            {
                "user_id": int(user_id),
                "username": username
            },
            to=room_id
        )
if __name__ == "__main__":

    clear_stale_presence()

    socketio.run(app, debug=True, use_reloader=False)