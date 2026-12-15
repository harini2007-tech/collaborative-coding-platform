
import "./Navbar.css";

function Navbar({ title, loggedInUser, onLogin, onRegister, onLogout, onLeaveRoom, activeRoom }) {
    return (
        <nav className="navbar">
            <h2>{title}</h2>

            <div className="navbar-buttons">
                {loggedInUser ? (
                    <>
                        <span className="navbar-welcome">
                            Welcome, {loggedInUser.username}
                        </span>

                        {activeRoom && (
                            <button className="leave-button" onClick={onLeaveRoom}>
                                Leave Room
                            </button>
                        )}

                        <button className="logout-button" onClick={onLogout}>
                            Logout
                        </button>
                    </>
                ) : (
                    <>
                        <button onClick={onLogin}>Login</button>
                        <button onClick={onRegister}>Register</button>
                    </>
                )}
            </div>
        </nav>
    );
}

export default Navbar;
