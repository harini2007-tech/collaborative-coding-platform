
import { useEffect, useState } from "react";
import "./RoomDetails.css";

function RoomDetails({ roomId }) {
    const [room, setRoom] = useState(null);

    useEffect(() => {
        async function fetchRoomDetails() {
            const response = await fetch(
                `http://127.0.0.1:5000/rooms/${roomId}`
            );

            const data = await response.json();

            if (response.ok) {
                setRoom(data);
            }
        }

        fetchRoomDetails();
    }, [roomId]);

    if (room === null) {
        return <p className="loading-message">Loading room details...</p>;
    }

    return (
        <div className="room-details-container">
            <div className="room-details-card">
                <h2>Room Details</h2>

                <div className="room-detail-row">
                    <span>Room ID</span>
                    <strong>{room.room_id}</strong>
                </div>

                <div className="room-detail-row">
                    <span>Room Code</span>
                    <strong>{room.room_code}</strong>
                </div>

                <div className="room-detail-row">
                    <span>Problem</span>
                    <strong>{room.problem_title || "No problem selected"}</strong>
                </div>

                <div className="room-detail-row">
                    <span>Created By User ID</span>
                    <strong>{room.created_by}</strong>
                </div>
            </div>
        </div>
    );
}

export default RoomDetails;
