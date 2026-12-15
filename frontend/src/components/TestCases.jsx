
import { useEffect, useState } from "react";
import "./TestCases.css";

function TestCases({ problemId }) {
    const [testCases, setTestCases] = useState([]);

    useEffect(() => {
        fetch(`http://127.0.0.1:5000/problems/${problemId}/test-cases`)
            .then((response) => response.json())
            .then((data) => {
                console.log(data);
                setTestCases(data);
            });
    }, [problemId]);

    return (
        <div className="test-cases">
            <h3>Test Cases</h3>

            {testCases.length === 0 ? (
                <p>No test cases available.</p>
            ) : (
                testCases.map((testCase) => (
                    <div className="test-case-card" key={testCase[0]}>
                        <p>
                            <strong>Input:</strong> {testCase[1]}
                        </p>

                        <p>
                            <strong>Expected Output:</strong> {testCase[2]}
                        </p>
                    </div>
                ))
            )}
        </div>
    );
}

export default TestCases;
