
import { useState,useEffect,useRef} from "react";
import { io } from "socket.io-client";
import "./CodingWorkspace.css";
function CodingWorkspace({ problemId, userId, roomId }) {
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("python");
  const [message, setMessage] = useState("");
  const [output, setOutput] = useState("");
  const [testResults, setTestResults] = useState([]);
  const [problem, setProblem] = useState(null);
  const [members,setMembers]=useState([]);
  const socketRef = useRef(null);
  useEffect(() => {

      const socket = io("http://127.0.0.1:5000");

      socketRef.current = socket;

      socket.on("connect", () => {
          console.log("Socket object created:", socket);
          console.log("Connected:", socket.id);
          console.log("Transport:", socket.io.engine.transport.name);
          socket.emit("join_room", {
              room_id: roomId,
              user_id: userId
          });

      });
      socket.on("room_joined", (data) => {

          console.log("Successfully joined room:", data.room_id);

      });

      socket.on("receive_code", (data) => {

          setCode(data.code);

      });
      socket.on("member_joined", (data) => {

          setMembers((prevMembers) => {

              const alreadyExists = prevMembers.some(
                  (member) => member.user_id === data.user_id
              );

              if (alreadyExists) {
                  return prevMembers;
              }

              return [...prevMembers, data];

          });

      });
      socket.on("member_left", (data) => {

          setMembers((prevMembers) =>
              prevMembers.filter(
                  (member) => member.user_id !== data.user_id
              )
          );

      });
      socket.on("online_members", (data) => {
          setMembers(data);
      });
      return () => {

          socket.disconnect();

          socketRef.current = null;

      };

  }, [roomId]);
  useEffect(() => {
  async function fetchProblem() {
    try {
      const response = await fetch(
        `http://127.0.0.1:5000/problems/${problemId}`
      );

      const data = await response.json();

      setProblem(data);
    } catch (error) {
      setMessage("Could not load the problem.");
    }
  }

  fetchProblem();
}, [problemId]);
  function handleCodeChange(event) {

      const newCode = event.target.value;
      setCode(newCode);

      socketRef.current?.emit("code_change", {
          room_id: roomId,
          code: newCode
      });

  }
  async function handleSubmit() {
    if (code.trim() === "") {
      setMessage("Please write some code first.");
      return;
    }

    try {
      const response = await fetch(
        "http://127.0.0.1:5000/submissions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            user_id: userId,
            problem_id: problemId,
            room_id: roomId,
            language: language,
            code: code,
          }),
        }
      );

      const data = await response.json();
      setMessage(data.message);
    } catch (error) {
      setMessage("Could not connect to the backend.");
    }
  }
  async function handleRun() {
    if (code.trim() === "") {
      setMessage("Please write some code first.");
      return;
    }

    try {
      const response = await fetch(
        "http://127.0.0.1:5000/run",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            user_id: userId,
            problem_id: problemId,
            room_id: roomId,
            language: language,
            code: code,
          }),
        }
      );

      const data = await response.json();

    setMessage(
      `${data.message} Submission ID: ${data.submission_id}`
    );
    setOutput(data.output);
    } catch (error) {
      setMessage("Could not connect to the backend.");
    }
  }
  async function handleRunTests() {
    if (code.trim() === "") {
      setMessage("Please write some code first.");
      return;
    }

    try {
      const response = await fetch(
        "http://127.0.0.1:5000/run-tests",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            problem_id: problemId,
            code: code,
          }),
        }
      );

      const data = await response.json();

      setTestResults(data);
    } catch (error) {
      setMessage("Could not connect to the backend.");
    }
  }
    return (
    <div className="coding-workspace">

      <div className="problem-section">
        {problem && (
          <>
            <h2>{problem.title}</h2>
            <p>{problem.description}</p>
            <p>Difficulty: {problem.difficulty}</p>
          </>
        )}
      </div>
      <div className="members-section">

          <h3>Room Members</h3>

          {members.length === 0 ? (
              <p>No other members have joined yet.</p>
          ) : (
              <ul>
                  {members.map((member) => (
                      <li key={member.user_id}>
                          {member.username}
                      </li>
                  ))}
              </ul>
          )}

      </div>      
      <div className="code-section">
        <h3>Write Your Code</h3>

        <div>
          <label htmlFor="language">
            Programming Language:
          </label>

          <select
            id="language"
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
          >
            <option value="python">Python</option>
          </select>
        </div>

        <textarea
          rows="15"
          cols="70"
          placeholder="Write your code here..."
          value={code}
          onChange={handleCodeChange}
        />

        <div>
          <button onClick={handleSubmit}>
            Submit Code
          </button>

          <button onClick={handleRun}>
            Run Code
          </button>

          <button onClick={handleRunTests}>
            Run Tests
          </button>
        </div>
      </div>

      {message && <p>{message}</p>}

      {output && (
        <div>
          <h3>Output</h3>
          <pre>{output}</pre>
        </div>
      )}

      {testResults.length > 0 && (
        <div className="results-section">
          <h3>Test Results</h3>

          {testResults.map((test) => (
            <div key={test.test_case_id}>
              <h4>
                Test Case {test.test_case_id} - {test.status}
              </h4>

              <p>
                <strong>Input:</strong> {test.input}
              </p>

              <p>
                <strong>Expected:</strong> {test.expected_output}
              </p>

              <p>
                <strong>Your Output:</strong> {test.actual_output}
              </p>

              <hr />
            </div>
          ))}
        </div>
      )}

    </div>
  );
    }

export default CodingWorkspace;
