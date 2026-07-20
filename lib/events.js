import { EventEmitter } from "events";

export const reportEvents = new EventEmitter();
reportEvents.setMaxListeners(50);
