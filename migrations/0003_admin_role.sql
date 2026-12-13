-- Migration 0003: Add role column to users for Admin Analytics Dashboard
ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'learner';
