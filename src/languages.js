// The languages users can pick, and the CodeMirror "mode" that highlights each one.
// Importing a mode file registers it with CodeMirror.
import 'codemirror/mode/javascript/javascript';
import 'codemirror/mode/python/python';
import 'codemirror/mode/clike/clike'; // Java, C, C++, C#
import 'codemirror/mode/go/go';
import 'codemirror/mode/rust/rust';
import 'codemirror/mode/htmlmixed/htmlmixed';
import 'codemirror/mode/css/css';
import 'codemirror/mode/sql/sql';

export const LANGUAGES = [
    { id: 'javascript', label: 'JavaScript', mode: { name: 'javascript' } },
    { id: 'typescript', label: 'TypeScript', mode: { name: 'javascript', typescript: true } },
    { id: 'python', label: 'Python', mode: { name: 'python' } },
    { id: 'java', label: 'Java', mode: 'text/x-java' },
    { id: 'c', label: 'C', mode: 'text/x-csrc' },
    { id: 'cpp', label: 'C++', mode: 'text/x-c++src' },
    { id: 'csharp', label: 'C#', mode: 'text/x-csharp' },
    { id: 'go', label: 'Go', mode: 'text/x-go' },
    { id: 'rust', label: 'Rust', mode: 'rust' },
    { id: 'html', label: 'HTML', mode: 'htmlmixed' },
    { id: 'css', label: 'CSS', mode: 'css' },
    { id: 'sql', label: 'SQL', mode: 'text/x-sql' },
];

export const DEFAULT_LANGUAGE = 'javascript';

export function getLanguage(id) {
    return LANGUAGES.find((l) => l.id === id) || LANGUAGES[0];
}