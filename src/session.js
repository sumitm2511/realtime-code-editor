// Remembers the username for this browser tab (sessionStorage), so a page
// refresh doesn't kick you out of the room. Each tab keeps its own value,
// so you can still test with different names in different tabs.
const KEY = 'codesync-username';

export function saveUsername(username) {
    try {
        sessionStorage.setItem(KEY, username);
    } catch (e) {
        // storage can be blocked (e.g. some private modes) - just skip it
    }
}

export function loadUsername() {
    try {
        return sessionStorage.getItem(KEY) || '';
    } catch (e) {
        return '';
    }
}