import { useEffect, useState } from "react";
import "../styling/Todos.css";
import type { Todo } from "../types/Todo";
import { TodoService } from "../services/TodoService";
import { IoIosCreate } from "react-icons/io";
import { MdDelete } from "react-icons/md";

const Todos = () => {
    const [todoText, setTodoText] = useState<string>("");
    const [todos, setTodos] = useState<Todo[]>([]);

    const handleCreateTodo = async () => {
        if (todoText.trim() === "") return;
        const newTodo = await TodoService.create(todoText);
        setTodos([...todos, newTodo]);
        setTodoText("");
    };
    const handleDeleteTodo = async (id: number) => {
        await TodoService.delete(id);
        setTodos(todos.filter((todo) => todo.id !== id));
    };
    const fetchTodos = async () => {
        const response = await TodoService.getAll();
        setTodos(response);
    };

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        fetchTodos();
    }, []);

    return (
        <div className="todo-wrapper">
            <h2 className="sidebar-label">To-do</h2>
            <div className="todo-create-wrapper">
                <input
                    type="text"
                    placeholder="Add a to-do…"
                    aria-label="New to-do"
                    value={todoText}
                    onChange={(e) => setTodoText(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") {
                            handleCreateTodo();
                        }
                    }}
                />
                <button
                    className="icon-button"
                    onClick={handleCreateTodo}
                    aria-label="Add to-do"
                    title="Add to-do"
                >
                    <IoIosCreate />
                </button>
            </div>
            <div className="todo-container">
                {todos.length > 0 ? (
                    <ul>
                        {todos.map((todo) => (
                            <li key={todo.id} className="todo-item">
                                <span className="todo-title">{todo.title}</span>
                                <button
                                    className="icon-button todo-delete"
                                    onClick={() => handleDeleteTodo(todo.id)}
                                    aria-label={`Delete "${todo.title}"`}
                                    title="Delete to-do"
                                >
                                    <MdDelete />
                                </button>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="sidebar-empty">Nothing to do.</p>
                )}
            </div>
        </div>
    );
};

export default Todos;
