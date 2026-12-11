import { useEffect, useState } from "react";
import "../styling/NotesPage.css";
import { NoteService } from "../services/NoteService";
import { FolderService } from "../services/FolderService";
import type { Folder } from "../types/Folder";
import type { Note } from "../types/Note";
import {
    MdCreateNewFolder,
    MdDelete,
    MdDeselect,
    MdLogout,
} from "react-icons/md";

import DeleteFolderModal from "../component/DeleteFolderModal";
import FolderTree, { type DragItem } from "../component/FolderTree";
import TipTapEditor from "../component/TipTapEditor";
import { useNavigate } from "react-router-dom";
import Todos from "../component/Todos";
import { IoMenu } from "react-icons/io5";

const NotesPage = () => {
    const navigate = useNavigate();

    const [folders, setFolders] = useState<Folder[]>([]);
    const [inputFolderName, setInputFolderName] = useState<string>("");
    const [selectedFolder, setSelectedFolder] = useState<number>();

    const [notes, setNotes] = useState<Note[]>([]);
    const [openNote, setOpenNote] = useState<Note>();
    const [noteChanged, setNoteChanged] = useState<boolean>(false);
    const [content, setContent] = useState<string>("");
    const [title, setTitle] = useState<string>("");

    const [tempTitle, setTempTitle] = useState<string>("");
    const [tempContent, setTempContent] = useState<string>("");

    const [modalOpen, setModalOpen] = useState<boolean>(false);

    const [notificationType, setNotificationType] = useState<string>("empty");
    const [notificationText, setNotificationText] = useState<string>("");
    const [notificationExit, setNotificationExit] = useState<boolean>(false);

    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<boolean>(false);

    const [leftBarOpen, setLeftBarOpen] = useState<boolean>(true);

    const [openFolders, setOpenFolders] = useState<number[]>([]);
    const [dragging, setDragging] = useState<DragItem>();
    const [dragOverId, setDragOverId] = useState<number>();
    const [rootDropActive, setRootDropActive] = useState<boolean>(false);

    const isTokenExpired = (): boolean => {
        const token = localStorage.getItem("token");
        if (!token) return true;

        try {
            const payload = JSON.parse(atob(token.split(".")[1]));
            const now = Math.floor(Date.now() / 1000);
            return payload.exp < now;
        } catch {
            return true;
        }
    };

    const logout = () => {
        localStorage.removeItem("token");
        navigate("/login");
    };

    const fetchNotes = async () => {
        try {
            const data = await NoteService.getAll();
            setNotes(data);
        } catch (err) {
            setError(true);
            console.error("Error: ", error);
            console.error("Error: ", err);
        } finally {
            setLoading(false);
        }
    };
    const fetchFolders = async () => {
        try {
            const data = await FolderService.getAll();
            setFolders(data);
        } catch (err) {
            setError(true);
            console.error("Error: ", err);
        } finally {
            setLoading(false);
        }
    };
    useEffect(() => {
        if (isTokenExpired()) {
            localStorage.removeItem("token");
            navigate("/login");
            return;
        }
        fetchNotes();
        fetchFolders();
    }, []);

    const handleSaveNote = async () => {
        if (!openNote || !noteChanged) return;
        await NoteService.update(openNote.id, title, content);
        await fetchNotes();
        setNoteChanged(false);
        setNotificationText("Saved note!");
        setNotificationType("save");
        handleNotification();
    };

    const handleOpenNote = async (note: Note) => {
        setTempTitle(note.title);
        setTempContent(note.content);
        if (openNote && noteChanged) {
            await handleSaveNote();
        }
        if (openNote && openNote.id === note.id) {
            setOpenNote(undefined);
            setTitle("");
            setContent("");
            return;
        }
        setOpenNote(note);
        setContent(note.content);
        setTitle(note.title);
        setNoteChanged(false);
    };

    const handleCreateNote = async () => {
        if (title === "" && content === "") return;
        const note = await NoteService.create(title, content, selectedFolder);
        fetchNotes();
        handleOpenNote(note);
        setNotificationText("Created note!");
        setNotificationType("add");
        handleNotification();
    };

    const handleUnselectNote = () => {
        setOpenNote(undefined);
        setTitle("");
        setContent("");
    };

    const handleDeleteNote = async () => {
        if (!openNote) return;
        await NoteService.delete(openNote.id);
        fetchNotes();
        handleUnselectNote();
        setNotificationText("Deleted note!");
        setNotificationType("delete");
        handleNotification();
    };

    const handleDeleteFolder = async () => {
        if (selectedFolder === undefined) return;
        await FolderService.delete(selectedFolder);
        fetchFolders();
        setSelectedFolder(undefined);
        setNotificationText("Deleted folder!");
        setNotificationType("delete");
        handleNotification();
    };

    const createFolder = async () => {
        const name = inputFolderName.trim();
        if (name === "") return;
        try {
            await FolderService.create(name, selectedFolder);
            await fetchFolders();
            if (selectedFolder !== undefined && !openFolders.includes(selectedFolder)) {
                setOpenFolders([...openFolders, selectedFolder]);
            }
        } catch (err) {
            console.error("Error: ", err);
        }
        setInputFolderName("");
    };

    const toggleOpenFolder = (folderId: number) => {
        setOpenFolders((prev) =>
            prev.includes(folderId)
                ? prev.filter((id) => id !== folderId)
                : [...prev, folderId],
        );
    };

    const handleDropOnRoot = async () => {
        const item = dragging;
        setDragging(undefined);
        setRootDropActive(false);
        if (item?.type !== "folder") return;
        const folder = folders.find((f) => f.id === item.id);
        if (!folder || folder.parentId == null) return;
        try {
            await FolderService.update(folder.id, folder.name, null);
            fetchFolders();
        } catch (err) {
            console.error("Error: ", err);
        }
    };

    const toggleLeftBar = () => {
        setLeftBarOpen(!leftBarOpen);
    };
    const handleNotification = () => {
        setNotificationExit(false);
        setTimeout(() => {
            setNotificationExit(true);

            setTimeout(() => {
                setNotificationText("");
                setNotificationType("");
            }, 350);
        }, 3000);
    };

    useEffect(() => {
        if (!noteChanged) return;

        const timeout = setTimeout(async () => {
            if (openNote) {
                handleSaveNote();
            } else {
                if (title !== "" && content !== "") {
                    handleCreateNote();
                }
            }
        }, 5000);

        return () => {
            clearTimeout(timeout);
        };
    }, [content, title, noteChanged, openNote]);

    useEffect(() => {
        if (tempTitle !== title || tempContent !== content) {
            setNoteChanged(true);
        }
    }, [tempTitle, tempContent, title, content]);

    const openNoteId = openNote?.id;
    useEffect(() => {
        if (openNoteId !== undefined && window.innerWidth <= 1000) {
            setLeftBarOpen(false);
        }
    }, [openNoteId]);

    const selectedFolderName = folders.find((f) => f.id === selectedFolder)?.name;

    if (loading) return "Loading...";
    return (
        <div className="notes-page-wrapper">
            {modalOpen && (
                <DeleteFolderModal
                    modalOpen={modalOpen}
                    onClose={() => setModalOpen(false)}
                    handleDeleteFolder={handleDeleteFolder}
                />
            )}
            <button
                className="icon-button notes-page-burger"
                onClick={toggleLeftBar}
                aria-label="Toggle sidebar"
                title="Toggle sidebar"
                aria-expanded={leftBarOpen}
                aria-controls="sidebar"
            >
                <IoMenu />
            </button>
            <aside
                id="sidebar"
                className={`sidebar ${leftBarOpen ? "" : "closed"}`}
            >
                <header className="sidebar-toolbar">
                    <input
                        value={inputFolderName}
                        onChange={(e) => setInputFolderName(e.target.value)}
                        placeholder={
                            selectedFolderName
                                ? `New folder in "${selectedFolderName}"…`
                                : "New folder…"
                        }
                        aria-label="Folder name"
                        onKeyDown={(e) => {
                            if (e.key === "Enter") {
                                createFolder();
                            }
                        }}
                    />
                    <button
                        className="icon-button"
                        onClick={createFolder}
                        aria-label="Create folder"
                        title="Create folder"
                    >
                        <MdCreateNewFolder />
                    </button>
                    {selectedFolder !== undefined && (
                        <button
                            className="icon-button"
                            onClick={() => setSelectedFolder(undefined)}
                            aria-label="Deselect folder"
                            title="Deselect folder"
                        >
                            <MdDeselect />
                        </button>
                    )}
                    {selectedFolder !== undefined && (
                        <button
                            className="icon-button"
                            onClick={() => setModalOpen(true)}
                            aria-label="Delete folder"
                            title="Delete folder"
                        >
                            <MdDelete />
                        </button>
                    )}
                </header>
                <section className="sidebar-section sidebar-notes" aria-labelledby="sidebar-notes-label">
                    <h2 id="sidebar-notes-label" className="sidebar-label">
                        Notes
                    </h2>
                    <div className="sidebar-scroll">
                        {dragging?.type === "folder" && (
                            <div
                                className={`root-drop-zone ${rootDropActive ? "is-drop-target" : ""}`}
                                onDragOver={(e) => {
                                    e.preventDefault();
                                    setRootDropActive(true);
                                }}
                                onDragLeave={() => setRootDropActive(false)}
                                onDrop={(e) => {
                                    e.preventDefault();
                                    handleDropOnRoot();
                                }}
                            >
                                Move to top level
                            </div>
                        )}
                        {folders.length > 0 || notes.length > 0 ? (
                            <FolderTree
                                parentId={null}
                                notes={notes}
                                folders={folders}
                                selectedFolder={selectedFolder}
                                setSelectedFolder={setSelectedFolder}
                                openNoteId={openNoteId}
                                openFolders={openFolders}
                                toggleOpen={toggleOpenFolder}
                                dragging={dragging}
                                setDragging={setDragging}
                                dragOverId={dragOverId}
                                setDragOverId={setDragOverId}
                                fetchNotes={fetchNotes}
                                fetchFolders={fetchFolders}
                                handleOpenNote={handleOpenNote}
                            />
                        ) : (
                            <p className="sidebar-empty">
                                No notes yet — start typing in the editor to
                                create one.
                            </p>
                        )}
                    </div>
                </section>
                <section className="sidebar-section sidebar-todos">
                    <Todos />
                </section>
                <footer className="sidebar-footer">
                    <button
                        onClick={logout}
                        className="icon-button"
                        aria-label="Log out"
                        title="Log out"
                    >
                        <MdLogout />
                    </button>
                </footer>
            </aside>
            <TipTapEditor
                content={content}
                setContent={setContent}
                title={title}
                setTitle={setTitle}
                setOpenNote={setOpenNote}
                openNote={openNote}
                setNoteChanged={setNoteChanged}
                handleDeleteNote={handleDeleteNote}
                handleSaveNote={handleSaveNote}
            />
            <div
                className={`notes-page-notification-wrapper ${notificationType} ${notificationExit ? "exit" : ""}`}
                role="status"
                aria-live="polite"
            >
                <label>{notificationText}</label>
            </div>
        </div>
    );
};

export default NotesPage;
