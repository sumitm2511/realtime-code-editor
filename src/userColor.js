// Gives every username a fixed colour, so the same person has the same
// colour in the sidebar avatar and on their cursor, on every screen.
const COLORS = [
    '#e06c75', // red
    '#61afef', // blue
    '#e5c07b', // yellow
    '#c678dd', // purple
    '#56b6c2', // cyan
    '#d19a66', // orange
    '#ff79c6', // pink
    '#98c379', // green
];

export function getUserColor(username = '') {
    let hash = 0;
    for (let i = 0; i < username.length; i++) {
        hash = (hash * 31 + username.charCodeAt(i)) >>> 0;
    }
    return COLORS[hash % COLORS.length];
}