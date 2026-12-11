import { useEditor, useEditorState, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import Highlight from "@tiptap/extension-highlight";
import TextAlign from "@tiptap/extension-text-align";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import CodeBlock from "@tiptap/extension-code-block";
import DragHandle from "@tiptap/extension-drag-handle";
import { TableKit } from "@tiptap/extension-table";
import Image from "@tiptap/extension-image";
import {
    CiTextAlignCenter,
    CiTextAlignLeft,
    CiTextAlignRight,
} from "react-icons/ci";
import { FaCode, FaListUl } from "react-icons/fa6";
import { IoCheckboxOutline } from "react-icons/io5";
import { FaListOl } from "react-icons/fa";
import { LuFullscreen, LuHeading1, LuHeading2 } from "react-icons/lu";
import { AiOutlineCloseSquare } from "react-icons/ai";
import {
    TbTableColumn,
    TbTableDashed,
    TbTablePlus,
    TbTableRow,
    TbRowRemove,
    TbColumnRemove,
    TbTableMinus,
} from "react-icons/tb";

import "../styling/TipTap.css";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Note } from "../types/Note";
import DeleteNoteModal from "./DeleteNoteModal";
import { TabIndent } from "./TabIndent";
import { MdDelete } from "react-icons/md";

type Props = {
    content: string;
    setContent: (html: string) => void;
    title: string;
    setTitle: (html: string) => void;
    setOpenNote: (html: Note | undefined) => void;
    openNote?: Note;
    setNoteChanged: React.Dispatch<React.SetStateAction<boolean>>;
    handleDeleteNote: () => void;
    handleSaveNote: () => void;
};

const TipTapEditor: React.FC<Props> = ({
    content,
    setContent,
    title,
    setTitle,
    setOpenNote,
    openNote,
    handleDeleteNote,
    handleSaveNote,
}) => {
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [tablePopupOpen, setTablePopupOpen] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    const [mobileFullscreen, setMobileFullScreen] = useState(false);

    const editor = useEditor({
        extensions: [
            StarterKit.configure({
                codeBlock: false,
            }),
            Underline,
            Link.configure({
                openOnClick: false,
            }),
            Highlight,
            TaskList,
            TaskItem.configure({
                nested: true,
            }),
            TextAlign.configure({
                types: ["heading", "paragraph"],
            }),
            CodeBlock,
            TabIndent,
            Image.configure({
                allowBase64: true,
                inline: true,
                resize: {
                    enabled: true,
                    directions: [
                        "top-left",
                        "top-right",
                        "bottom-left",
                        "bottom-right",
                    ], // can be any direction or diagonal combination
                    minWidth: 50,
                    minHeight: 50,
                    alwaysPreserveAspectRatio: true,
                },
            }),
            DragHandle.configure({
                render: () => {
                    const handle = document.createElement("div");
                    handle.className = "custom-drag-handle";
                    handle.innerHTML = "⋮⋮";
                    return handle;
                },
            }),
            TableKit.configure({
                table: { resizable: true },
            }),
        ],
        content,
        onUpdate: ({ editor }) => {
            setContent(editor.getHTML());
        },
    });

    const tableState = useEditorState({
        editor,
        selector: ({ editor }) => ({
            canAddRow: editor?.can().addRowAfter() ?? false,
            canAddColumn: editor?.can().addColumnAfter() ?? false,
            canDeleteRow: editor?.can().deleteRow() ?? false,
            canDeleteColumn: editor?.can().deleteColumn() ?? false,
            canDeleteTable: editor?.can().deleteTable() ?? false,
        }),
    });

    const formatState = useEditorState({
        editor,
        selector: ({ editor }) => ({
            bold: editor?.isActive("bold") ?? false,
            italic: editor?.isActive("italic") ?? false,
            underline: editor?.isActive("underline") ?? false,
            strike: editor?.isActive("strike") ?? false,
            heading1: editor?.isActive("heading", { level: 1 }) ?? false,
            heading2: editor?.isActive("heading", { level: 2 }) ?? false,
            bulletList: editor?.isActive("bulletList") ?? false,
            orderedList: editor?.isActive("orderedList") ?? false,
            taskList: editor?.isActive("taskList") ?? false,
            codeBlock: editor?.isActive("codeBlock") ?? false,
            alignLeft: editor?.isActive({ textAlign: "left" }) ?? false,
            alignCenter: editor?.isActive({ textAlign: "center" }) ?? false,
            alignRight: editor?.isActive({ textAlign: "right" }) ?? false,
        }),
    });

    const editorRef = useRef<HTMLDivElement>(null);
    const tablePopupRef = useRef<HTMLDivElement>(null);
    const tablePopupAnchorRef = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const popup = tablePopupRef.current;
        if (!tablePopupOpen || !popup) return;

        // Keep the centered popup inside the viewport on narrow screens
        const edgeMargin = 16;
        const clampToViewport = () => {
            popup.style.setProperty("--popup-shift", "0px");
            const rect = popup.getBoundingClientRect();
            let shift = 0;
            if (rect.right > window.innerWidth - edgeMargin) {
                shift = window.innerWidth - edgeMargin - rect.right;
            }
            if (rect.left + shift < edgeMargin) {
                shift = edgeMargin - rect.left;
            }
            popup.style.setProperty("--popup-shift", `${shift}px`);
        };

        clampToViewport();
        window.addEventListener("resize", clampToViewport);
        return () => window.removeEventListener("resize", clampToViewport);
    }, [tablePopupOpen]);

    useEffect(() => {
        if (!tablePopupOpen) return;

        const handlePointerDown = (e: PointerEvent) => {
            if (!tablePopupAnchorRef.current?.contains(e.target as Node)) {
                setTablePopupOpen(false);
            }
        };
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") setTablePopupOpen(false);
        };

        document.addEventListener("pointerdown", handlePointerDown);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("pointerdown", handlePointerDown);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [tablePopupOpen]);

    const toggleTablePopup = () => {
        setTablePopupOpen(!tablePopupOpen);
    };

    const scrollToTop = () => {
        if (editorRef.current) {
            editorRef.current.scrollTop = 0;
        }
    };

    const handleCloseNote = async () => {
        handleSaveNote();
        setOpenNote(undefined);
        setTitle("");
        setContent("");
    };

    const checkIfMobile = () => {
        if (window.innerWidth <= 1000) {
            setIsMobile(true);
        }
    }

    useEffect(() => {
        if (!editor) return;

        if (editor.getHTML() !== content) {
            editor.commands.setContent(content || "");
        }
    }, [content, editor]);

    useEffect(() => {
        scrollToTop();
        checkIfMobile();
    }, [openNote]);

    if (!editor) return null;

    return (
        <div className="tiptap-wrapper">
            {deleteModalOpen && (
                <DeleteNoteModal
                    modalOpen={deleteModalOpen}
                    onClose={() => setDeleteModalOpen(false)}
                    handleDeleteNote={handleDeleteNote}
                />
            )}
            <div className="tiptap-title-wrapper">
                <input
                    type="text"
                    className="tiptap-title-input"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                />
                <button
                    onClick={handleCloseNote}
                    className="icon-button tiptap-close-button"
                    aria-label="Close note"
                    title="Close note"
                >
                    <AiOutlineCloseSquare />
                </button>
                {openNote && (
                    <button
                        onClick={() => setDeleteModalOpen(true)}
                        className="icon-button tiptap-delete-button"
                    aria-label="Delete note"
                    title="Delete note"
                    >
                        <MdDelete />
                    </button>
                )}
            </div>
            <div className="tiptap-toolbar">
                <button
                    aria-pressed={formatState?.bold ?? false}
                    aria-label="Bold"
                    title="Bold"
                    onClick={() => editor.chain().focus().toggleBold().run()}
                >
                    B
                </button>
                <button
                    aria-pressed={formatState?.italic ?? false}
                    aria-label="Italic"
                    title="Italic"
                    onClick={() => editor.chain().focus().toggleItalic().run()}
                >
                    I
                </button>
                <button
                    aria-pressed={formatState?.underline ?? false}
                    aria-label="Underline"
                    title="Underline"
                    onClick={() =>
                        editor.chain().focus().toggleUnderline().run()
                    }
                >
                    U
                </button>
                <button
                    aria-pressed={formatState?.strike ?? false}
                    aria-label="Strikethrough"
                    title="Strikethrough"
                    onClick={() => editor.chain().focus().toggleStrike().run()}
                >
                    S
                </button>

                <button
                    aria-pressed={formatState?.heading1 ?? false}
                    aria-label="Heading 1"
                    title="Heading 1"
                    onClick={() =>
                        editor.chain().focus().toggleHeading({ level: 1 }).run()
                    }
                >
                    <LuHeading1 />
                </button>
                <button
                    aria-pressed={formatState?.heading2 ?? false}
                    aria-label="Heading 2"
                    title="Heading 2"
                    onClick={() =>
                        editor.chain().focus().toggleHeading({ level: 2 }).run()
                    }
                >
                    <LuHeading2 />
                </button>

                <button
                    aria-pressed={formatState?.bulletList ?? false}
                    aria-label="Bullet list"
                    title="Bullet list"
                    onClick={() =>
                        editor.chain().focus().toggleBulletList().run()
                    }
                >
                    <FaListUl />
                </button>
                <button
                    aria-pressed={formatState?.orderedList ?? false}
                    aria-label="Numbered list"
                    title="Numbered list"
                    onClick={() =>
                        editor.chain().focus().toggleOrderedList().run()
                    }
                >
                    <FaListOl />
                </button>
                <button
                    aria-pressed={formatState?.taskList ?? false}
                    aria-label="Checklist"
                    title="Checklist"
                    onClick={() =>
                        editor.chain().focus().toggleTaskList().run()
                    }
                >
                    <IoCheckboxOutline />
                </button>

                <button
                    aria-pressed={formatState?.codeBlock ?? false}
                    aria-label="Code block"
                    title="Code block"
                    onClick={() =>
                        editor.chain().focus().toggleCodeBlock().run()
                    }
                >
                    <FaCode />
                </button>
                <div className="table-popup-anchor" ref={tablePopupAnchorRef}>
                    <button
                        onClick={toggleTablePopup}
                        className={tablePopupOpen ? "is-active" : undefined}
                        aria-label="Table"
                        title="Table"
                        aria-haspopup="true"
                        aria-expanded={tablePopupOpen}
                    >
                        <TbTableDashed />
                    </button>
                    <div
                        ref={tablePopupRef}
                        style={{ display: tablePopupOpen ? "flex" : "none" }}
                        className="table-popup"
                        role="toolbar"
                        aria-label="Table actions"
                    >
                        <div className="table-popup-group">
                            <button
                                aria-label="Insert table"
                                title="Insert table"
                                onClick={() => {
                                    editor
                                        .chain()
                                        .focus()
                                        .insertTable({
                                            rows: 3,
                                            cols: 3,
                                            withHeaderRow: true,
                                        })
                                        .run();
                                    setTablePopupOpen(false);
                                }}
                            >
                                <TbTablePlus />
                            </button>
                            <button
                                aria-label="Add row"
                                title="Add row"
                                disabled={!tableState?.canAddRow}
                                onClick={() =>
                                    editor.chain().focus().addRowAfter().run()
                                }
                            >
                                <TbTableRow />
                            </button>
                            <button
                                aria-label="Add column"
                                title="Add column"
                                disabled={!tableState?.canAddColumn}
                                onClick={() =>
                                    editor.chain().focus().addColumnAfter().run()
                                }
                            >
                                <TbTableColumn />
                            </button>
                        </div>
                        <div className="table-popup-group table-popup-group--remove">
                            <button
                                aria-label="Delete row"
                                title="Delete row"
                                disabled={!tableState?.canDeleteRow}
                                onClick={() =>
                                    editor.chain().focus().deleteRow().run()
                                }
                            >
                                <TbRowRemove />
                            </button>
                            <button
                                aria-label="Delete column"
                                title="Delete column"
                                disabled={!tableState?.canDeleteColumn}
                                onClick={() =>
                                    editor.chain().focus().deleteColumn().run()
                                }
                            >
                                <TbColumnRemove />
                            </button>
                            <button
                                aria-label="Delete table"
                                title="Delete table"
                                disabled={!tableState?.canDeleteTable}
                                onClick={() =>
                                    editor.chain().focus().deleteTable().run()
                                }
                            >
                                <TbTableMinus />
                            </button>
                        </div>
                    </div>
                </div>
                <button
                    aria-pressed={formatState?.alignLeft ?? false}
                    aria-label="Align left"
                    title="Align left"
                    onClick={() =>
                        editor.chain().focus().setTextAlign("left").run()
                    }
                >
                    <CiTextAlignLeft />
                </button>
                <button
                    aria-pressed={formatState?.alignCenter ?? false}
                    aria-label="Align center"
                    title="Align center"
                    onClick={() =>
                        editor.chain().focus().setTextAlign("center").run()
                    }
                >
                    <CiTextAlignCenter />
                </button>
                <button
                    aria-pressed={formatState?.alignRight ?? false}
                    aria-label="Align right"
                    title="Align right"
                    onClick={() =>
                        editor.chain().focus().setTextAlign("right").run()
                    }
                >
                    <CiTextAlignRight />
                </button>
            </div>
            <div
                ref={editorRef}
                className={`editor-wrapper ${mobileFullscreen ? "mobile-fullscreen" : ""}`}
                onKeyDown={(e) => {
                    if (e.key === "Tab") {
                        e.preventDefault();
                    }
                }}
            >
                {isMobile && (
                    <button
                        className="mobile-fullscreen-button"
                        onClick={() => setMobileFullScreen(!mobileFullscreen)}
                    >
                        <LuFullscreen />
                    </button>
                )}
                <EditorContent editor={editor} />
            </div>
        </div>
    );
};

export default TipTapEditor;
