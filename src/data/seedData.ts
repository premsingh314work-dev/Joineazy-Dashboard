import type { Assignment, SubmissionMap, User } from '../types';

export const SEED_USERS: User[] = [
  {
    id: 'admin-1',
    name: 'Dr. Elena Vance',
    email: 'elena.vance@joineazy.edu',
    role: 'admin',
    department: 'Computer Science',
    avatarInitials: 'EV',
  },
  {
    id: 'admin-2',
    name: 'Prof. Marcus Sterling',
    email: 'm.sterling@joineazy.edu',
    role: 'admin',
    department: 'Data Science',
    avatarInitials: 'MS',
  },
  {
    id: 'student-1',
    name: 'Aarav Patel',
    email: 'aarav.patel@student.joineazy.edu',
    role: 'student',
    department: 'B.Tech CS',
    avatarInitials: 'AP',
  },
  {
    id: 'student-2',
    name: 'Maya Lin',
    email: 'maya.lin@student.joineazy.edu',
    role: 'student',
    department: 'B.Tech CS',
    avatarInitials: 'ML',
  },
  {
    id: 'student-3',
    name: "Liam O'Connor",
    email: 'liam.oconnor@student.joineazy.edu',
    role: 'student',
    department: 'B.Sc Data Science',
    avatarInitials: 'LO',
  },
  {
    id: 'student-4',
    name: 'Sofia Rodriguez',
    email: 'sofia.rodriguez@student.joineazy.edu',
    role: 'student',
    department: 'B.Tech CS',
    avatarInitials: 'SR',
  },
  {
    id: 'student-5',
    name: 'Noah Kim',
    email: 'noah.kim@student.joineazy.edu',
    role: 'student',
    department: 'B.Sc Data Science',
    avatarInitials: 'NK',
  },
];

const daysFromToday = (offsetDays: number): string => {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().split('T')[0];
};

export const SEED_ASSIGNMENTS: Assignment[] = [
  {
    id: 'asgn-1',
    title: 'React Component Architecture & Hooks',
    description:
      'Build a reusable modal and form validation system using custom React hooks. Upload your zipped repository and a short walkthrough video to the Drive folder.',
    dueDate: daysFromToday(4),
    driveLink: 'https://drive.google.com/drive/folders/1react-architecture-demo',
    createdBy: 'admin-1',
    assignedTo: 'all',
    createdAt: daysFromToday(-7),
  },
  {
    id: 'asgn-2',
    title: 'REST API Design & OpenAPI Spec',
    description:
      'Author an OpenAPI 3.1 specification for a campus library service with pagination, filtering, and error schemas. Submit the exported YAML and PDF.',
    dueDate: daysFromToday(-2),
    driveLink: 'https://drive.google.com/drive/folders/1rest-openapi-demo',
    createdBy: 'admin-1',
    assignedTo: 'all',
    createdAt: daysFromToday(-14),
  },
  {
    id: 'asgn-3',
    title: 'Distributed Consensus Case Study',
    description:
      'Write a 1,500-word comparative analysis of Raft vs. Paxos focusing on leader election and log replication under network partitions.',
    dueDate: daysFromToday(10),
    driveLink: 'https://drive.google.com/drive/folders/1raft-paxos-study',
    createdBy: 'admin-1',
    assignedTo: ['student-1', 'student-2', 'student-4'],
    createdAt: daysFromToday(-3),
  },
  {
    id: 'asgn-4',
    title: 'Exploratory Data Analysis: Urban Mobility',
    description:
      'Clean and analyze the provided bike-share dataset. Include at least four visualizations and a markdown summary of key findings.',
    dueDate: daysFromToday(2),
    driveLink: 'https://drive.google.com/drive/folders/1eda-mobility-demo',
    createdBy: 'admin-2',
    assignedTo: 'all',
    createdAt: daysFromToday(-6),
  },
  {
    id: 'asgn-5',
    title: 'Gradient Descent From Scratch',
    description:
      'Implement batch and stochastic gradient descent in NumPy without high-level ML libraries, and plot convergence curves across learning rates.',
    dueDate: daysFromToday(7),
    driveLink: 'https://drive.google.com/drive/folders/1gradient-descent-demo',
    createdBy: 'admin-2',
    assignedTo: ['student-1', 'student-3', 'student-5'],
    createdAt: daysFromToday(-4),
  },
];

export const SEED_SUBMISSIONS: SubmissionMap = {
  'asgn-1': {
    'student-1': new Date(Date.now() - 86400000 * 2).toISOString(),
    'student-2': new Date(Date.now() - 86400000 * 1).toISOString(),
    'student-4': new Date(Date.now() - 3600000 * 12).toISOString(),
  },
  'asgn-2': {
    'student-1': new Date(Date.now() - 86400000 * 4).toISOString(),
    'student-3': new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  'asgn-4': {
    'student-1': new Date(Date.now() - 86400000 * 1).toISOString(),
    'student-2': new Date(Date.now() - 86400000 * 1).toISOString(),
    'student-3': new Date(Date.now() - 3600000 * 5).toISOString(),
    'student-5': new Date(Date.now() - 3600000 * 2).toISOString(),
  },
};
