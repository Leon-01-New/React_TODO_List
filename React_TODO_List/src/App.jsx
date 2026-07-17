import { useState, useEffect } from "react";
import { db } from "./firebase";
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  updateDoc,
} from "firebase/firestore";

function App() {
  const [todos, setTodos] = useState([]);
  const [input, setInput] = useState("");

  // 🔹 READ: Fetch all todos
  const fetchTodos = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, "todos"));
      const data = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setTodos(data);
    } catch (error) {
      console.error("Error fetching todos:", error);
    }
  };

  // 🔹 CREATE: Add todo
  const addTodos = async () => {
    if (input.trim()) {
      try {
        await addDoc(collection(db, "todos"), {
          text: input,
          completed: false,
        });
        setInput("");
        fetchTodos(); // refresh list
      } catch (error) {
        console.error("Error adding todo:", error);
      }
    }
  };

  // 🔹 UPDATE: Toggle completed
  const toggleTodo = async (id, currentStatus) => {
    try {
      const todoRef = doc(db, "todos", id);
      await updateDoc(todoRef, {
        completed: !currentStatus,
      });
      fetchTodos();
    } catch (error) {
      console.error("Error updating todo:", error);
    }
  };

  // 🔹 DELETE: Remove todo
  const deleteTodo = async (id) => {
    try {
      await deleteDoc(doc(db, "todos", id));
      fetchTodos();
    } catch (error) {
      console.error("Error deleting todo:", error);
    }
  };

  // 🔹 Load todos on first render
  useEffect(() => {
    fetchTodos();
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-r from-blue-600 to-emerald-400 p-4">
      <div className="bg-white shadow-lg rounded-3xl p-8 w-full max-w-md">
        <h1 className="text-3xl font-bold text-center text-gray-900 mb-6">
          REACT TODO LIST
        </h1>

        {/* Input area */}
        <div className="mb-6 flex">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            type="text"
            placeholder="Add a new task..."
            className="flex-grow px-4 py-2 border rounded-l-lg focus:outline-none focus:ring-2 focus:ring-blue-500 border-r-0"
          />
          <button
            onClick={addTodos}
            className="bg-blue-600 text-white px-5 py-2 rounded-r-lg font-semibold hover:bg-blue-700 transition duration-200"
          >
            Add
          </button>
        </div>

        {/* To-Do List Area */}
        <ul className="space-y-2">
          {todos.map((todo) => (
            <li
              key={todo.id}
              className="flex items-center gap-3 p-3 rounded-lg bg-slate-100 border border-gray-200"
            >
              <input
                type="checkbox"
                checked={todo.completed}
                onChange={() => toggleTodo(todo.id, todo.completed)}
                className="w-4 h-4 text-blue-600"
              />

              <span
                className={`text-gray-800 ${
                  todo.completed ? "line-through text-gray-400" : ""
                }`}
              >
                {todo.text}
              </span>

              <button
                onClick={() => deleteTodo(todo.id)}
                className="ml-auto border-none px-3 py-1 rounded-lg bg-red-500 text-white hover:bg-red-600 text-sm transition duration-150"
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default App;