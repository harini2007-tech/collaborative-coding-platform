
import { useEffect, useState } from "react";
import "./RoomMembers.css";

function RoomMembers({ roomId }) {
    const [members, setMembers] = useState([]);

    useEffect(() => {
        async function fetchMembers() {
            const response = await fetch(
                `http://127.0.0.1:5000/rooms/${roomId}/members`
            );

            const data = await response.json();

            if (response.ok) {
                setMembers(data);
            }
        }

        fetchMembers();
    }, [roomId]);

    return (
        <div className="room-members-container">
            <div className="room-members-card">
                <h3>Room Members</h3>

                {members.length === 0 ? (
                    <p className="no-members">No members found.</p>
                ) : (
                    <ul>
                        {members.map((member) => (
                            <li key={member.user_id}>
                                <span className="member-avatar">
                                    {member.username.charAt(0).toUpperCase()}
                                </span>

                                <span className="member-name">
                                    {member.username}
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}

export default RoomMembers;
