import fs from 'fs';
import path from 'path';

export interface Comment {
  id: string;
  text: string;
  author: string;
  createdAt: string;
  clientId: string;
}

export interface Question {
  id: string;
  text: string;
  author: string;
  createdAt: string;
  votes: string[]; // array of clientIds who voted
  clientId: string;
  status: 'active' | 'answering' | 'answered';
  comments?: Comment[];
  reactions?: Record<string, string[]>; // emoji -> array of clientIds
}

export interface Interaction {
  timestamp: string;
  clientId: string;
  action:
    | 'create_session'
    | 'add_question'
    | 'edit_question'
    | 'delete_question'
    | 'toggle_vote'
    | 'set_status'
    | 'add_comment'
    | 'delete_comment'
    | 'lock_session'
    | 'unlock_session'
    | 'add_reaction'
    | 'delete_session';
  details: any;
}

export interface Session {
  id: string;
  title: string;
  description: string;
  hostPasscode: string;
  createdAt: string;
  isLocked: boolean;
  isArchived?: boolean;
  questions: Question[];
  interactions: Interaction[];
}

// Store files in a configurable directory
const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data', 'sessions');

// Ensure directory exists
function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

// Get session file path
function getSessionPath(id: string): string {
  // Sanitize path to prevent directory traversal
  const safeId = path.basename(id);
  return path.join(DATA_DIR, `${safeId}.json`);
}

// Read session from file
export async function getSession(id: string): Promise<Session | null> {
  ensureDir();
  const filePath = getSessionPath(id);
  if (!fs.existsSync(filePath)) {
    return null;
  }
  try {
    const data = await fs.promises.readFile(filePath, 'utf8');
    const session = JSON.parse(data) as Session;

    // Auto-archiving logic (virada do dia)
    if (!session.isArchived) {
      const createdDate = new Date(session.createdAt);
      const now = new Date();
      const createdMidnight = new Date(createdDate.getFullYear(), createdDate.getMonth(), createdDate.getDate()).getTime();
      const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      
      if (todayMidnight > createdMidnight) {
        session.isArchived = true;
        session.isLocked = true;
        await saveSession(session);
      }
    }

    return session;
  } catch (error) {
    console.error(`Failed to read session ${id}:`, error);
    return null;
  }
}

// Write session to file (atomic write)
export async function saveSession(session: Session): Promise<boolean> {
  ensureDir();
  const filePath = getSessionPath(session.id);
  const tempPath = `${filePath}.tmp`;
  try {
    const data = JSON.stringify(session, null, 2);
    // Write to a temporary file first, then rename it (atomic write)
    await fs.promises.writeFile(tempPath, data, 'utf8');
    await fs.promises.rename(tempPath, filePath);
    return true;
  } catch (error) {
    console.error(`Failed to save session ${session.id}:`, error);
    // Cleanup temp file if it exists
    if (fs.existsSync(tempPath)) {
      try {
        fs.unlinkSync(tempPath);
      } catch (_) {}
    }
    return false;
  }
}

// Delete session (atomic file removal)
export async function deleteSessionFile(id: string): Promise<boolean> {
  const filePath = getSessionPath(id);
  if (fs.existsSync(filePath)) {
    try {
      await fs.promises.unlink(filePath);
      return true;
    } catch (e) {
      console.error(`Failed to delete session ${id}:`, e);
      return false;
    }
  }
  return true;
}

// List all sessions (metadata only)
export async function listSessions(): Promise<Array<{ id: string; title: string; createdAt: string; questionCount: number; isArchived: boolean }>> {
  ensureDir();
  try {
    const files = await fs.promises.readdir(DATA_DIR);
    const jsonFiles = files.filter(f => f.endsWith('.json'));
    
    const list = [];
    for (const file of jsonFiles) {
      try {
        const filePath = path.join(DATA_DIR, file);
        const data = await fs.promises.readFile(filePath, 'utf8');
        const session = JSON.parse(data) as Session;
        
        let archived = !!session.isArchived;
        // Also apply auto-archiving logic for the list view if it hasn't been accessed yet
        if (!archived) {
          const createdDate = new Date(session.createdAt);
          const now = new Date();
          const createdMidnight = new Date(createdDate.getFullYear(), createdDate.getMonth(), createdDate.getDate()).getTime();
          const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
          if (todayMidnight > createdMidnight) {
            archived = true;
          }
        }

        list.push({
          id: session.id,
          title: session.title,
          createdAt: session.createdAt,
          questionCount: session.questions.length,
          isArchived: archived
        });
      } catch (err) {
        // Skip unreadable files
      }
    }
    // Sort newest first
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    console.error('Failed to list sessions:', error);
    return [];
  }
}

// Record an interaction helper
export function createInteraction(
  clientId: string,
  action: Interaction['action'],
  details: any
): Interaction {
  return {
    timestamp: new Date().toISOString(),
    clientId,
    action,
    details
  };
}
