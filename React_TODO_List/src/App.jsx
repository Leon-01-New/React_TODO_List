import { useState, useEffect } from "react";
import { db, auth, googleProvider } from "./firebase";
import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  updateDoc,
  query,
  where,
} from "firebase/firestore";
import { signInWithPopup, signOut, onAuthStateChanged } from "firebase/auth";
import toast, { Toaster } from "react-hot-toast";

function App() {
  const [todos, setTodos] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // 🔹 Modal State & Form Fields
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [taskText, setTaskText] = useState("");
  const [taskDateTime, setTaskDateTime] = useState("");

  // 🔹 AUTH listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // 🔹 READ: Fetch only the logged-in user's todos
  const fetchTodos = async () => {
    if (!auth.currentUser) return;
    try {
      const q = query(
        collection(db, "todos"), 
        where("userId", "==", auth.currentUser.uid)
      );
      
      const querySnapshot = await getDocs(q);
      const data = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setTodos(data);
    } catch (error) {
      console.error("Error fetching todos:", error);
      toast.error("Failed to load todos.");
    }
  };

  useEffect(() => {
    if (user) {
      fetchTodos();
    } else {
      setTodos([]);
    }
  }, [user]);

  // 🔹 LOGIN handler
  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      toast.success("Logged in successfully!");
    } catch (error) {
      console.error("Login failed:", error);
      toast.error("Login failed. Please try again.");
    }
  };

  // 🔹 LOGOUT handler
  const handleLogout = async () => {
    try {
      await signOut(auth);
      toast.success("Logged out successfully.");
    } catch (error) {
      console.error("Logout failed:", error);
      toast.error("Logout failed.");
    }
  };

  // 🔹 CREATE: Add todo from modal data
  const handleAddTodo = async (e) => {
    e.preventDefault();
    if (!taskText.trim()) {
      toast.error("Please enter a task description.");
      return;
    }
    if (!taskDateTime) {
      toast.error("Please select a date and time.");
      return;
    }

    if (user) {
      try {
        await addDoc(collection(db, "todos"), {
          userId: user.uid,            // Keeps fetch query working
          user_id: user.uid,           // Exact field name requested
          text: taskText,
          datetime: taskDateTime,
          completed: false,
        });

        // Reset and close
        setTaskText("");
        setTaskDateTime("");
        setIsModalOpen(false);
        toast.success("Task added!");
        fetchTodos();
      } catch (error) {
        console.error("Error adding todo:", error);
        toast.error("Failed to add task.");
      }
    }
  };

  // 🔹 UPDATE: Toggle completed
  const toggleTodo = async (id, currentStatus) => {
    if (!user) return;
    try {
      const todoRef = doc(db, "todos", id);
      await updateDoc(todoRef, {
        completed: !currentStatus,
      });
      toast.success(currentStatus ? "Task marked incomplete" : "Task completed!");
      fetchTodos();
    } catch (error) {
      console.error("Error updating todo:", error);
      toast.error("Failed to update task.");
    }
  };

  // 🔹 DELETE: Remove todo
  const deleteTodo = async (id) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, "todos", id));
      toast.success("Task deleted.");
      fetchTodos();
    } catch (error) {
      console.error("Error deleting todo:", error);
      toast.error("Failed to delete task.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <p className="text-gray-500 font-semibold">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-r from-blue-600 to-emerald-400 p-4 relative">
      
      <Toaster position="top-right" reverseOrder={false} />

      {/* 🔒 LOGIN MODAL */}
      {!user && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-2xl max-w-sm w-full text-center">
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">Authentication Required</h2>
            <p className="text-sm sm:text-base text-gray-600 mb-6">Please log in with your Google account to access your todo list.</p>
            <button
              onClick={handleLogin}
              className="w-full flex items-center justify-center gap-3 bg-white border border-gray-300 text-gray-700 font-semibold py-3 px-4 rounded-xl shadow-sm hover:bg-gray-50 transition duration-200 text-sm sm:text-base"
            >
              <svg className="w-5 h-5 flex-shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.7 12.3c0-.8-.1-1.7-.2-2.5H12v4.8h6.6c-.3 1.5-1.1 2.8-2.4 3.7v3.1h3.9c2.3-2.1 3.6-5.2 3.6-9.1z"/>
                <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3.1c-1.1.7-2.5 1.2-4.1 1.2-3.2 0-5.8-2.1-6.8-5H1.2v3.2C3.2 21.3 7.3 24 12 24z"/>
                <path fill="#FBBC05" d="M5.2 14.2c-.3-.8-.4-1.7-.4-2.7s.1-1.9.4-2.7V5.6H1.2C.4 7.2 0 9.1 0 11.2s.4 4 1.2 5.6l4-3.2z"/>
                <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C17.9 1.1 15.1 0 12 0 7.3 0 3.2 2.7 1.2 6.6l4 3.2c1-2.9 3.6-5 6.8-5z"/>
              </svg>
              Sign in with Google
            </button>
          </div>
        </div>
      )}

      {/* ➕ CREATE DATA MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-2xl max-w-md w-full">
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4">Create New Task</h2>
            <form onSubmit={handleAddTodo} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Task Description
                </label>
                <input
                  type="text"
                  value={taskText}
                  onChange={(e) => setTaskText(e.target.value)}
                  placeholder="What needs to be done?"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm sm:text-base"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Due Date & Time
                </label>
                <input
                  type="datetime-local"
                  value={taskDateTime}
                  onChange={(e) => setTaskDateTime(e.target.value)}
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm sm:text-base"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm font-semibold text-gray-500 hover:text-gray-700 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-2 rounded-lg text-sm transition duration-200"
                >
                  Add Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Main Todo Container */}
      <div className="bg-white shadow-lg rounded-3xl p-5 sm:p-8 w-full max-w-md my-4">
        <div className="flex justify-between items-center mb-6 gap-2">
          <h1 className="text-xl sm:text-3xl font-bold text-gray-900 tracking-tight">
            REACT TODO LIST
          </h1>
          {user && (
            <button 
              onClick={handleLogout}
              className="text-xs font-semibold text-gray-500 hover:text-red-500 transition duration-150 flex-shrink-0 bg-slate-100 px-2 py-1 rounded-md sm:bg-transparent sm:p-0"
            >
              Sign Out
            </button>
          )}
        </div>

        {/* Trigger Button to Open Create Modal */}
        {user && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="w-full mb-6 bg-blue-600 text-white px-5 py-3 rounded-xl font-semibold hover:bg-blue-700 transition duration-200 text-sm sm:text-base flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
            </svg>
            Add New Task
          </button>
        )}

        {/* To-Do List Area */}
        <ul className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
          {todos.map((todo) => (
            <li
              key={todo.id}
              className="flex items-center gap-3 p-3 rounded-lg bg-slate-100 border border-gray-200 min-w-0"
            >
              <input
                type="checkbox"
                checked={todo.completed}
                onChange={() => toggleTodo(todo.id, todo.completed)}
                className="w-4 h-4 text-blue-600 flex-shrink-0 cursor-pointer"
              />

              {/* Task Text & Datetime wrapper */}
              <div className="flex flex-col min-w-0 flex-grow pr-2">
                <span
                  className={`text-sm sm:text-base text-gray-800 break-words ${
                    todo.completed ? "line-through text-gray-400" : ""
                  }`}
                >
                  {todo.text}
                </span>
                {todo.datetime && (
                  <span className="text-[10px] sm:text-xs text-gray-500">
                    📅 {new Date(todo.datetime).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                  </span>
                )}
              </div>

              <button
                onClick={() => deleteTodo(todo.id)}
                className="ml-auto border-none px-2.5 py-1 rounded-lg bg-red-500 text-white hover:bg-red-600 text-xs sm:text-sm transition duration-150 flex-shrink-0"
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