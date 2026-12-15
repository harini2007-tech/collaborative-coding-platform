
import { useState } from "react";

import Navbar from "./components/Navbar";
import Login from "./components/Login";
import Register from "./components/Register";
import Problems from "./components/Problems";
import ProblemDetails from "./components/ProblemDetails";
import CreateRoom from "./components/CreateRoom";
import JoinRoom from "./components/JoinRoom";
import RoomDetails from "./components/RoomDetails";
import RoomMembers from "./RoomMembers";
import CodingWorkspace from "./CodingWorkspace";

function App() {
    const [page, setPage] = useState("home");
    const [selectedProblem, setSelectedProblem] = useState(null);
    const [activeRoom, setActiveRoom] = useState(null);
    const [loggedInUser, setLoggedInUser] = useState(null);

    function handleLogin() {
        setPage("login");
    }

    function handleRegister() {
        setPage("register");
    }

    function handleLogout() {
        setLoggedInUser(null);
        setSelectedProblem(null);
        setActiveRoom(null);
        setPage("home");
    }

    function handleLeaveRoom() {
        setActiveRoom(null);
        setSelectedProblem(null);
    }

    const currentProblemId = activeRoom
        ? activeRoom.problemId
        : selectedProblem;

    return (
        <div>
            <Navbar
                title="Collab Coding"
                loggedInUser={loggedInUser}
                onLogin={handleLogin}
                onRegister={handleRegister}
                onLogout={handleLogout}
                onLeaveRoom={handleLeaveRoom}
                activeRoom={activeRoom}
            />

            {!loggedInUser && page === "home" && (
                <h1>Welcome to Collab Coding</h1>
            )}

            {!loggedInUser && page === "login" && (
                <Login
                    onLoginSuccess={(user) => {
                        setLoggedInUser(user);
                        setPage("home");
                    }}
                    loggedInUser={loggedInUser}
                />
            )}

            {!loggedInUser && page === "register" && (
                <Register />
            )}

            {/* Show problems when no room is active */}
            {loggedInUser && activeRoom === null && (
                <>
                    {selectedProblem === null ? (
                        <>
                            <Problems
                                onSelectProblem={setSelectedProblem}
                            />
                            <JoinRoom
                            userId={loggedInUser.id}
                            onRoomJoined={setActiveRoom}
                            />
                        </>
                    ) : (
                        <>
                            <ProblemDetails
                                problemId={selectedProblem}
                                onBack={() => setSelectedProblem(null)}
                            />

                            <CreateRoom
                                problemId={selectedProblem}
                                userId={loggedInUser.id}
                                onRoomCreated={setActiveRoom}
                            />
                        </>
                    )}
                </>
            )}

            {/* Show room information */}
            {activeRoom !== null && (
                <>
                    <RoomDetails roomId={activeRoom.roomId} />

                    <RoomMembers roomId={activeRoom.roomId} />
                </>
            )}

            {/* Show the collaborative workspace */}
            {loggedInUser && activeRoom !== null && (
                <CodingWorkspace
                    problemId={activeRoom.problemId}
                    userId={loggedInUser.id}
                    roomId={activeRoom.roomId}
                />
            )}
        </div>
    );
}

export default App;
