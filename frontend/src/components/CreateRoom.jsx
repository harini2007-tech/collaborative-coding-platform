
import { useState } from "react";
import "./CreateRoom.css";

function CreateRoom({ problemId, userId, onRoomCreated }) {
    const [roomCode, setRoomCode] = useState("");
    const [message, setMessage] = useState("");

    async function handleCreateRoom(event) {
        event.preventDefault();

        const response = await fetch("http://127.0.0.1:5000/rooms", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                problem_id: problemId,
                user_id: userId,
            }),
        });

        const data = await response.json();

        setMessage(data.message);

        if (response.ok) {
            setRoomCode(data.room_code);

            onRoomCreated({
                roomId: data.room_id,
                problemId: data.problem_id,
            });
        }
    }

    return (
        <div className="room-form-container">
            <div className="room-form-card">
                <h2>Create Coding Room</h2>

                <p>Create a room and invite others to solve this problem together.</p>

                <div className="selected-problem">
                    Selected Problem ID: <strong>{problemId}</strong>
                </div>

                <form onSubmit={handleCreateRoom}>
                    <button type="submit">Create Room</button>
                </form>

                {roomCode && (
                    <div className="room-code-display">
                        <p>Your Room Code</p>
                        <strong>{roomCode}</strong>
                    </div>
                )}

                {message && <p className="room-message">{message}</p>}
            </div>
        </div>
    );
}

export default CreateRoom;
