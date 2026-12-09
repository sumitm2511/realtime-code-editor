import React, { useEffect, useRef } from 'react';
import Codemirror from 'codemirror';
import 'codemirror/lib/codemirror.css';
import 'codemirror/mode/javascript/javascript';
import 'codemirror/theme/dracula.css';
import 'codemirror/addon/edit/closetag';
import 'codemirror/addon/edit/closebrackets';
import ACTIONS from '../Actions';

export const Editor = ({ socket, roomId, onCodeChange }) => {
  const editorRef = useRef(null);
  const textareaRef = useRef(null);

  // Always hold the latest props, so the CodeMirror 'change' handler
  // (created only once) never uses stale values.
  const latestProps = useRef({ socket, roomId, onCodeChange });
  latestProps.current = { socket, roomId, onCodeChange };

  // 1. Create the CodeMirror editor once, and clean it up on unmount
  useEffect(() => {
    const editor = Codemirror.fromTextArea(textareaRef.current, {
      mode: { name: 'javascript', json: true },
      theme: 'dracula',
      autoCloseTags: true,
      autoCloseBrackets: true,
      lineNumbers: true,
    });
    editorRef.current = editor;

    editor.on('change', (instance, changes) => {
      const { origin } = changes;
      const code = instance.getValue();
      const { socket, roomId, onCodeChange } = latestProps.current;
      onCodeChange(code);

      // 'setValue' means the change came from another user, so don't send it back
      if (origin !== 'setValue') {
        socket?.emit(ACTIONS.CODE_CHANGE, { roomId, code });
      }
    });

    return () => {
      editor.toTextArea();
      editorRef.current = null;
    };
  }, []);

  // 2. Listen for code from other users. Runs again whenever the socket changes,
  //    because `socket` is React state (a ref change would not re-run this).
  useEffect(() => {
    if (!socket) return;

    const handler = ({ code }) => {
      const editor = editorRef.current;
      if (code !== null && editor && editor.getValue() !== code) {
        editor.setValue(code);
      }
    };

    socket.on(ACTIONS.CODE_CHANGE, handler);
    return () => {
      socket.off(ACTIONS.CODE_CHANGE, handler);
    };
  }, [socket]);

  return <textarea ref={textareaRef} />;
};

export default Editor;