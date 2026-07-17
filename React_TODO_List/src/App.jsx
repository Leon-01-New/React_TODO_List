import { useState } from "react";

function App() {
  const [todos, setTodos] = useState([]);
  const [input, setInput] = useState("");

  const addTodos = () => {
    if (input.trim()) {
      setTodos([...todos, { id: Date.now(), text: input, completed: false }]);
      setInput("");
    }
  };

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
            <li key={todo.id} className="flex items-center gap-3 p-3 rounded-lg bg-slate-100 border border-gray-200">
              <input
                type="checkbox"
                checked={todo.completed}
                onChange={() =>
                  setTodos(
                    todos.map((t) =>
                      t.id === todo.id ? { ...t, completed: !t.completed } : t
                    )
                  )
                }
                className="w-4 h-4 text-blue-600"
              />
              <span className={`text-gray-800 ${todo.completed ? "line-through text-gray-400" : ""}`}>
                {todo.text}
              </span>

              {/* Fixed Syntax Error, Tailwind typos, and aligned to the right with ml-auto */}
              <button 
                onClick={() => setTodos(todos.filter((t) => t.id !== todo.id))} 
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