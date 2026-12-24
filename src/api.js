// Klien RPC Jemara (React JavaScript).
// `createActionClient` mengembalikan proxy yang mengirim POST {action, args}
// ke `/actions` dan mengembalikan respons dari server.
import { createActionClient } from "./runtime-client";

export const api = createActionClient();
