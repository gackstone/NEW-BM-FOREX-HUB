/**
 * BM Forex Hub — Live Classes & Mentorship Service
 * Manages elite trading webinars, schedules, meeting links, and real-time live class statuses.
 */

import { v4 as uuidv4 } from 'uuid';
import { getDatabaseAsync } from '../../db/db';

export interface LiveClass {
  id: string;
  title: string;
  instructor: string;
  class_date: string;
  class_time: string;
  duration_minutes: number;
  description?: string;
  meeting_link: string;
  is_live: number;
  meeting_ready: number;
  created_at: string;
}

export class LiveClassesService {
  /**
   * List upcoming and active live classes
   */
  static async listClasses(onlyUpcoming: boolean = false): Promise<LiveClass[]> {
    const db = await getDatabaseAsync();
    let sql = 'SELECT * FROM live_classes';
    if (onlyUpcoming) {
      sql += " WHERE class_date >= date('now')";
    }
    sql += ' ORDER BY class_date ASC, class_time ASC';
    return db.query<LiveClass>(sql);
  }

  /**
   * Schedule a new live class
   */
  static async createClass(params: {
    title: string;
    instructor: string;
    classDate: string;
    classTime: string;
    durationMinutes?: number;
    description?: string;
    meetingLink: string;
  }): Promise<LiveClass> {
    const db = await getDatabaseAsync();
    const id = uuidv4();
    const duration = params.durationMinutes || 60;

    await db.run(
      `INSERT INTO live_classes (id, title, instructor, class_date, class_time, duration_minutes, description, meeting_link, is_live, meeting_ready, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, CURRENT_TIMESTAMP)`,
      [id, params.title, params.instructor, params.classDate, params.classTime, duration, params.description || '', params.meetingLink]
    );

    const created = await db.get<LiveClass>('SELECT * FROM live_classes WHERE id = ?', [id]);
    return created!;
  }

  /**
   * Update class live state
   */
  static async setLiveStatus(id: string, isLive: boolean, meetingReady: boolean = true) {
    const db = await getDatabaseAsync();
    await db.run(
      'UPDATE live_classes SET is_live = ?, meeting_ready = ? WHERE id = ?',
      [isLive ? 1 : 0, meetingReady ? 1 : 0, id]
    );
    return { success: true, id, isLive };
  }

  /**
   * Delete class
   */
  static async deleteClass(id: string) {
    const db = await getDatabaseAsync();
    await db.run('DELETE FROM live_classes WHERE id = ?', [id]);
    return { success: true };
  }
}
