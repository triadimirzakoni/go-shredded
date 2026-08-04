// src/lib/db.ts
import Dexie, { Table } from 'dexie';
import { WorkoutTemplate, WorkoutSession, BodyMetric } from '../types/database';

export class GoShreddedDB extends Dexie {
  templates!: Table<WorkoutTemplate, number>;
  sessions!: Table<WorkoutSession, number>;
  metrics!: Table<BodyMetric, number>;

  constructor() {
    super('GoShreddedDatabase');
    
    // Inisialisasi tabel dan index untuk pencarian
    this.version(1).stores({
      templates: '++id, name',
      sessions: '++id, templateName, date',
      metrics: '++id, date'
    });
  }
}

export const db = new GoShreddedDB();