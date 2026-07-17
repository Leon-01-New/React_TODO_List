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

  // 🔹 Filter Modal State & Filter/Search Options
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [filterId, setFilterId] = useState(""); // Individual ID Search
  const [filterText, setFilterText] = useState(""); // Individual Text Search
  const [filterStatus, setFilterStatus] = useState("all"); // "all" | "active" | "completed"
  const [filterStartDate, setFilterStartDate] = useState("");
  const [filterEndDate, setFilterEndDate] = useState("");

  // 🔹 Sort State
  const [sortConfig, setSortConfig] = useState({ key: "datetime", direction: "asc" });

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
      
      // Map raw Firebase documents
      const rawData = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      // Sort raw data chronologically first to assign serial IDs consistently
      const sortedByCreation = rawData.sort((a, b) => {
        const aTime = a.datetime ? new Date(a.datetime).getTime() : 0;
        const bTime = b.datetime ? new Date(b.datetime).getTime() : 0;
        return aTime - bTime;
      });

      // Map Firestore UUIDs to sequential human-readable "T001" strings
      const formattedData = sortedByCreation.map((item, index) => {
        const serialNumber = String(index + 1).padStart(3, "0");
        return {
          ...item,
          customId: `T${serialNumber}`, 
        };
      });

      setTodos(formattedData);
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
          userId: user.uid,            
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

  // 🔹 Handle Sorting Logic
  const requestSort = (key) => {
    let direction = "asc";
    if (sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });
  };

  // Helper to render sort arrows
  const getSortIcon = (key) => {
    if (sortConfig.key !== key) return "↕️";
    return sortConfig.direction === "asc" ? "🔼" : "🔽";
  };

  // Check if any filter is currently active to display the pulse indicator dot
  const hasActiveFilters = 
    filterId !== "" || 
    filterText !== "" || 
    filterStatus !== "all" || 
    filterStartDate !== "" || 
    filterEndDate !== "";

  // Reset all search/filter states back to default
  const resetFilters = () => {
    setFilterId("");
    setFilterText("");
    setFilterStatus("all");
    setFilterStartDate("");
    setFilterEndDate("");
    toast.success("All filters cleared.");
  };

  // 🔹 Filter and Sort Data in real-time
  const filteredAndSortedTodos = [...todos]
    .filter((todo) => {
      // 1. Individual ID Filter
      let matchesId = true;
      if (filterId.trim()) {
        matchesId = todo.customId?.toLowerCase().includes(filterId.toLowerCase());
      }

      // 2. Individual Text Filter
      let matchesText = true;
      if (filterText.trim()) {
        matchesText = todo.text?.toLowerCase().includes(filterText.toLowerCase());
      }

      // 3. Status Filter
      let matchesStatus = true;
      if (filterStatus === "active") {
        matchesStatus = !todo.completed;
      } else if (filterStatus === "completed") {
        matchesStatus = todo.completed;
      }

      // 4. Date Range Filter
      let matchesDate = true;
      if (todo.datetime) {
        const todoTime = new Date(todo.datetime).getTime();
        if (filterStartDate) {
          const startTime = new Date(filterStartDate).setHours(0, 0, 0, 0);
          if (todoTime < startTime) matchesDate = false;
        }
        if (filterEndDate) {
          const endTime = new Date(filterEndDate).setHours(23, 59, 59, 999);
          if (todoTime > endTime) matchesDate = false;
        }
      } else if (filterStartDate || filterEndDate) {
        matchesDate = false;
      }

      return matchesId && matchesText && matchesStatus && matchesDate;
    })
    .sort((a, b) => {
      let aVal = a[sortConfig.key] || "";
      let bVal = b[sortConfig.key] || "";

      if (sortConfig.key === "id") {
        aVal = a.customId || "";
        bVal = b.customId || "";
      }

      if (sortConfig.key === "completed") {
        aVal = aVal ? 1 : 0;
        bVal = bVal ? 1 : 0;
      }

      if (aVal < bVal) return sortConfig.direction === "asc" ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <p className="text-gray-500 font-semibold">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-r from-blue-600 to-emerald-400 p-4 sm:p-6 relative">
      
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

      {/* 🔍 COMPREHENSIVE FILTER MODAL */}
      {isFilterModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white p-6 rounded-3xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <span>⚙️</span> Advanced Search & Filter
            </h2>
            
            <div className="space-y-4">
              {/* Individual ID Search */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
                  Filter by ID
                </label>
                <input
                  type="text"
                  placeholder="e.g. T001"
                  value={filterId}
                  onChange={(e) => setFilterId(e.target.value)}
                  className="w-full px-3 py-1.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-slate-50"
                />
              </div>

              {/* Individual Description/Text Search */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
                  Filter by Description
                </label>
                <input
                  type="text"
                  placeholder="e.g. Shopping"
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  className="w-full px-3 py-1.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-slate-50"
                />
              </div>

              {/* Status Selector */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                  Completion Status
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {["all", "active", "completed"].map((status) => (
                    <button
                      key={status}
                      onClick={() => setFilterStatus(status)}
                      className={`py-1.5 px-3 text-xs font-semibold rounded-lg border capitalize transition ${
                        filterStatus === status 
                          ? "bg-blue-600 text-white border-transparent" 
                          : "bg-white text-gray-600 hover:bg-gray-50 border-gray-200"
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              {/* Start Date */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={filterStartDate}
                  onChange={(e) => setFilterStartDate(e.target.value)}
                  className="w-full px-3 py-1.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>

              {/* End Date */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
                  End Date
                </label>
                <input
                  type="date"
                  value={filterEndDate}
                  onChange={(e) => setFilterEndDate(e.target.value)}
                  className="w-full px-3 py-1.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-between items-center gap-2 pt-5 mt-4 border-t border-gray-100">
              <button
                onClick={resetFilters}
                className="text-xs font-semibold text-red-500 hover:text-red-700 transition"
              >
                Reset Filters
              </button>
              
              <button
                onClick={() => setIsFilterModalOpen(false)}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-1.5 rounded-lg text-xs transition duration-200"
              >
                Close & Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Todo Container */}
      <div className="bg-white shadow-xl rounded-3xl p-5 sm:p-8 w-full max-w-5xl my-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
              Task Hub
            </h1>
            <p className="text-sm text-gray-500">Organize and track your schedule</p>
          </div>
          {user && (
            <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
              {/* ➡️ Side-by-Side Control Buttons (Add Task + Filter Modal trigger) */}
              <div className="flex flex-row items-center gap-2 w-full sm:w-auto">
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-xl font-semibold hover:bg-blue-700 transition duration-200 text-sm flex items-center justify-center gap-1.5"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                  </svg>
                  Add Task
                </button>
                <button
                  onClick={() => setIsFilterModalOpen(true)}
                  className="bg-slate-100 hover:bg-slate-200 text-gray-700 px-4 py-2 rounded-xl font-semibold transition duration-200 text-sm flex items-center justify-center gap-1.5 border border-gray-200 relative"
                >
                  <span>🔍</span> Search & Filter
                  {hasActiveFilters && (
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-pulse"></span>
                  )}
                </button>
              </div>

              <button 
                onClick={handleLogout}
                className="text-xs font-semibold text-gray-500 hover:text-red-500 transition duration-150 bg-slate-100 px-3 py-2 rounded-md self-center"
              >
                Sign Out
              </button>
            </div>
          )}
        </div>

        {/* Global Quick Sorting Header Strip */}
        {user && (
          <div className="mb-3 flex flex-col md:flex-row justify-between items-center gap-3 bg-slate-50 p-4 rounded-2xl border border-gray-100">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
              {filteredAndSortedTodos.length} Active Display Tasks
            </span>
            <div className="flex gap-2 items-center">
              <span className="text-xs text-gray-400 font-semibold uppercase whitespace-nowrap">Sort By:</span>
              <button
                onClick={() => requestSort("id")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold border transition ${
                  sortConfig.key === "id" ? "bg-blue-50 border-blue-200 text-blue-600" : "bg-white border-gray-200 text-gray-600"
                }`}
              >
                ID {getSortIcon("id")}
              </button>
              <button
                onClick={() => requestSort("text")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold border transition ${
                  sortConfig.key === "text" ? "bg-blue-50 border-blue-200 text-blue-600" : "bg-white border-gray-200 text-gray-600"
                }`}
              >
                Text {getSortIcon("text")}
              </button>
              <button
                onClick={() => requestSort("datetime")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold border transition ${
                  sortConfig.key === "datetime" ? "bg-blue-50 border-blue-200 text-blue-600" : "bg-white border-gray-200 text-gray-600"
                }`}
              >
                Date {getSortIcon("datetime")}
              </button>
            </div>
          </div>
        )}

        {/* List (<li>) Area */}
        {filteredAndSortedTodos.length > 0 ? (
          <ul className="space-y-2">
            {filteredAndSortedTodos.map((todo) => (
              <li 
                key={todo.id} 
                className={`flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border gap-3 transition-all duration-200 ${
                  todo.completed 
                    ? "bg-slate-50/80 border-emerald-200 opacity-75" 
                    : "bg-white border-gray-100 hover:border-blue-200 hover:shadow-sm"
                }`}
              >
                {/* Checkbox, ID badge, and Description */}
                <div className="flex items-center gap-3 min-w-0 flex-grow">
                  <input
                    type="checkbox"
                    checked={todo.completed}
                    onChange={() => toggleTodo(todo.id, todo.completed)}
                    className="w-5 h-5 text-blue-600 rounded-md border-gray-300 focus:ring-blue-500 cursor-pointer flex-shrink-0"
                  />
                  
                  <span 
                    title="Click to copy ID"
                    onClick={() => {
                      navigator.clipboard.writeText(todo.customId);
                      toast.success(`Copied ID ${todo.customId}!`);
                    }}
                    className="text-xs font-semibold font-mono text-blue-600 cursor-pointer hover:underline bg-blue-50 px-2 py-0.5 rounded-md flex-shrink-0"
                  >
                    {todo.customId}
                  </span>

                  <div className="min-w-0 flex-grow">
                    <p className={`text-sm sm:text-base font-medium text-gray-800 break-words ${
                      todo.completed ? "line-through text-gray-400" : ""
                    }`}>
                      {todo.text}
                    </p>
                  </div>
                </div>

                {/* Date & Actions wrapper */}
                <div className="flex justify-between sm:justify-end items-center gap-4 border-t pt-2 sm:border-t-0 sm:pt-0 border-gray-100 flex-shrink-0">
                  {/* Datetime badge */}
                  <div className="text-xs text-gray-600 font-medium">
                    {todo.datetime ? (
                      <span className="flex items-center gap-1 text-gray-500 whitespace-nowrap">
                        📅 {new Date(todo.datetime).toLocaleDateString()} at {new Date(todo.datetime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </div>

                  {/* Delete button */}
                  <button
                    onClick={() => deleteTodo(todo.id)}
                    className="text-red-500 hover:text-white hover:bg-red-500 border border-red-200 hover:border-transparent px-3 py-1 rounded-lg text-xs font-semibold transition duration-150"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="text-center py-12 border border-dashed border-gray-200 rounded-3xl bg-slate-50">
            <span className="text-4xl">📭</span>
            <p className="mt-2 text-sm text-gray-400">No tasks matched your criteria.</p>
            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 transition"
              >
                Clear Filters & Search
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;