import { Timestamp } from 'firebase/firestore';

export interface User {
  uid: string;
  displayName: string;
  photoURL: string;
  groupIds: string[];
  createdAt: Timestamp;
}

export interface Group {
  id: string;
  name: string;
  inviteCode: string;
  memberIds: string[];
  createdBy: string;
  createdAt: Timestamp;
}

export interface Photo {
  path: string;
  uploadedBy: string;
  uploadedAt: Timestamp;
}

export interface Pin {
  id: string;
  lat: number;
  lng: number;
  title: string;
  memo: string;
  visitedDate: Timestamp | null;
  photos: Photo[];
  createdBy: string;
  createdAt: Timestamp;
  updatedBy: string;
  updatedAt: Timestamp;
}

export interface InviteCode {
  groupId: string;
}
