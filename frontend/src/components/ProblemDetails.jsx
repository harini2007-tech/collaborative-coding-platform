
import { useEffect, useState } from "react";
import TestCases from "./TestCases";
import "./ProblemDetails.css";

function ProblemDetails({ problemId, onBack }) {
    const [problem, setProblem] = useState(null);

    useEffect(() => {
        fetch(`http://127.0.0.1:5000/problems/${problemId}`)
            .then((response) => response.json())
            .then((data) => {
                console.log(data);
                setProblem(data);
            });
    }, [problemId]);

    if (problem === null) {
        return <p className="loading-message">Loading...</p>;
    }

    return (
        <div className="problem-details-container">
            <button className="back-button" onClick={onBack}>
                ← Back to Problems
            </button>

            <div className="problem-details-card">
                <h2>{problem.title}</h2>

                <span className={`difficulty-badge ${problem.difficulty?.toLowerCase()}`}>
                    {problem.difficulty}
                </span>

                <div className="problem-description">
                    <h3>Problem Description</h3>
                    <p>{problem.description}</p>
                </div>

                <div className="test-cases-container">
                    <TestCases problemId={problemId} />
                </div>
            </div>
        </div>
    );
}

export default ProblemDetails;
