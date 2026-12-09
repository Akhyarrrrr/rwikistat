export interface PublicUser { uid: string; displayName: string; photoURL: string; verified?: boolean; role?: string }
export interface ForumPost { id: string; data: { uid: string; title: string; deleting?: boolean; cleanupNotice?: string; topics: string; images: string[]; likes: number; likedBy?: string[]; bookmarks?: string[]; createdAt?: { _seconds: number } }; user: PublicUser; commentCount: number }
export interface ForumComment { id: string; data: { uid: string; text: string; createdAt?: { _seconds: number } }; user: PublicUser }
