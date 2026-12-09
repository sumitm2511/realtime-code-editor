const ACTIONS = {
    JOIN: 'join',
    JOINED: 'joined',
    DISCONNECTED: 'disconnected',
    LEAVE: 'leave',

    // Yjs (CRDT) collaboration events
    YJS_SYNC: 'yjs-sync',     // server -> new client: the room's full document
    YJS_UPDATE: 'yjs-update', // client <-> server: a small change to the document
    AWARENESS_UPDATE: 'awareness-update', // client <-> server: cursor position, name, colour
};

module.exports = ACTIONS;