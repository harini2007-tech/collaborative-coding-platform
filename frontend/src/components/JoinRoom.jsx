
import { useState } from "react";
import "./JoinRoom.css";

function JoinRoom({ onRoomJoined, userId }) {
    const [roomCode, setRoomCode] = useState("");
    const [message, setMessage] = useState("");

    async function handleJoinRoom(event) {
        event.preventDefault();

        const response = await fetch("http://127.0.0.1:5000/rooms/join", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                room_code: roomCode,
                user_id: userId,
            }),
        });

        const data = await response.json();

        setMessage(data.message);

        if (response.ok) {
            onRoomJoined({
                roomId: data.room_id,
                problemId: data.problem_id,
            });
        }
    }

    return (
        <div className="room-form-container">
            <div className="room-form-card">
                <h2>Join Coding Room</h2>

                <p>Enter the room code shared by your teammate.</p>

                <form onSubmit={handleJoinRoom}>
                    <label>Room Code</label>

                    <input
                        type="text"
                        placeholder="Enter room code"
                        value={roomCode}
                        onChange={(event) => setRoomCode(event.target.value)}
                        required
                    />

                    <button type="submit">Join Room</button>
                </form>

                {message && <p className="room-message">{message}</p>}
            </div>
        </div>
    );
}

export default JoinRoom;
