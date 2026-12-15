
import { useEffect, useState } from "react";
import "./Problems.css";

function Problems({ onSelectProblem }) {
    const [problems, setProblems] = useState([]);

    useEffect(() => {
        fetch("http://127.0.0.1:5000/problems")
            .then((response) => response.json())
            .then((data) => setProblems(data))
            .catch((error) => console.error("Error fetching problems:", error));
    }, []);

    return (
        <div className="problems-container">
            <div className="problems-heading">
                <h2>Practice Problems</h2>
                <p>Choose a problem and start coding with your team.</p>
            </div>

            <div className="problems-list">
                {problems.map((problem) => (
                    <div
                        className="problem-card"
                        key={problem[0]}
                        onClick={() => onSelectProblem(problem[0])}
                    >
                        <div className="problem-card-header">
                            <h3>{problem[1]}</h3>
                            <span className={`difficulty ${problem[3]?.toLowerCase()}`}>
                                {problem[3]}
                            </span>
                        </div>

                        <p>{problem[2]}</p>

                        <span className="solve-link">View Problem →</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default Problems;
