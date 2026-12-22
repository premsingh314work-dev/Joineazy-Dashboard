import type {
  Acknowledgement,
  Assignment,
  Course,
  Group,
  SubmissionMap,
  User,
} from '../types';

export const STORAGE_KEYS = {
  users: 'joineazy_users_v2',
  session: 'joineazy_session_v2',
  courses: 'joineazy_courses_v2',
  assignments: 'joineazy_assignments_v2',
  groups: 'joineazy_groups_v2',
  acknowledgements: 'joineazy_acknowledgements_v2',
  submissions: 'joineazy_submissions_v2',
  currentUserId: 'joineazy_current_user_id_v2',
  darkMode: 'joineazy_dark_mode_v2',
} as const;

export const SEED_USERS: User[] = [
  {
    id: 'admin-1',
    name: 'Dr. Elena Vance',
    email: 'elena@demo.com',
    password: 'password123',
    role: 'admin',
    department: 'Computer Science',
    avatarInitials: 'EV',
  },
  {
    id: 'admin-2',
    name: 'Prof. Marcus Sterling',
    email: 'marcus@demo.com',
    password: 'password123',
    role: 'admin',
    department: 'Data Science',
    avatarInitials: 'MS',
  },
  {
    id: 'student-1',
    name: 'Aarav Patel',
    email: 'aarav@demo.com',
    password: 'password123',
    role: 'student',
    department: 'B.Tech CS',
    avatarInitials: 'AP',
  },
  {
    id: 'student-2',
    name: 'Maya Lin',
    email: 'maya@demo.com',
    password: 'password123',
    role: 'student',
    department: 'B.Tech CS',
    avatarInitials: 'ML',
  },
  {
    id: 'student-3',
    name: "Liam O'Connor",
    email: 'liam@demo.com',
    password: 'password123',
    role: 'student',
    department: 'B.Sc Data Science',
    avatarInitials: 'LO',
  },
  {
    id: 'student-4',
    name: 'Sofia Rodriguez',
    email: 'sofia@demo.com',
    password: 'password123',
    role: 'student',
    department: 'B.Tech CS',
    avatarInitials: 'SR',
  },
  {
    id: 'student-5',
    name: 'Noah Kim',
    email: 'noah@demo.com',
    password: 'password123',
    role: 'student',
    department: 'B.Sc Data Science',
    avatarInitials: 'NK',
  },
];

export const SEED_COURSES: Course[] = [
  {
    id: 'course-1',
    name: 'Software Engineering',
    code: 'CS301',
    professorId: 'admin-1',
    studentIds: ['student-1', 'student-2', 'student-3', 'student-4'],
  },
  {
    id: 'course-2',
    name: 'Distributed Systems',
    code: 'CS305',
    professorId: 'admin-1',
    studentIds: ['student-1', 'student-2', 'student-5'],
  },
  {
    id: 'course-3',
    name: 'Applied Machine Learning',
    code: 'DS202',
    professorId: 'admin-2',
    studentIds: ['student-3', 'student-4', 'student-5'],
  },
];

const offsetIso = (offsetDays: number, hour = 17, minute = 0): string => {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
};

export const SEED_ASSIGNMENTS: Assignment[] = [
  {
    id: 'asgn-1',
    courseId: 'course-1',
    title: 'React Component Architecture & Hooks',
    description:
      'Build a reusable modal and form validation system using custom React hooks. Upload your zipped repository and a short walkthrough video to the OneDrive folder.',
    deadline: offsetIso(4, 17, 0),
    oneDriveLink: 'https://1drv.ms/f/s!react-architecture-demo',
    submissionType: 'individual',
    createdBy: 'admin-1',
    assignedTo: ['student-1', 'student-2', 'student-3', 'student-4'],
    createdAt: offsetIso(-7, 9, 0),
  },
  {
    id: 'asgn-2',
    courseId: 'course-1',
    title: 'REST API Design & OpenAPI Spec',
    description:
      'Author an OpenAPI 3.1 specification for a campus library service with pagination, filtering, and error schemas. Submit the exported YAML and PDF.',
    deadline: offsetIso(-2, 18, 0),
    oneDriveLink: 'https://1drv.ms/f/s!rest-openapi-demo',
    submissionType: 'individual',
    createdBy: 'admin-1',
    assignedTo: ['student-1', 'student-2', 'student-3', 'student-4'],
    createdAt: offsetIso(-14, 10, 0),
  },
  {
    id: 'asgn-3',
    courseId: 'course-1',
    title: 'Team Sprint: Campus Event Planner',
    description:
      'Collaborate in your course group to deliver the architecture doc, wireframe PDF, and initial prototype repository.',
    deadline: offsetIso(6, 23, 59),
    oneDriveLink: 'https://1drv.ms/f/s!campus-event-planner',
    submissionType: 'group',
    createdBy: 'admin-1',
    assignedTo: ['student-1', 'student-2', 'student-3', 'student-4'],
    createdAt: offsetIso(-3, 11, 0),
  },
  {
    id: 'asgn-4',
    courseId: 'course-2',
    title: 'Distributed Consensus Case Study',
    description:
      'Write a 1,500-word comparative analysis of Raft vs. Paxos focusing on leader election and log replication under network partitions.',
    deadline: offsetIso(9, 17, 0),
    oneDriveLink: 'https://1drv.ms/f/s!raft-paxos-study',
    submissionType: 'individual',
    createdBy: 'admin-1',
    assignedTo: ['student-1', 'student-2', 'student-5'],
    createdAt: offsetIso(-4, 14, 0),
  },
  {
    id: 'asgn-5',
    courseId: 'course-2',
    title: 'Fault-Tolerant Key-Value Store',
    description:
      'Implement a replicated key-value store with heartbeat checks and submit your benchmark report to OneDrive.',
    deadline: offsetIso(-1, 20, 0),
    oneDriveLink: 'https://1drv.ms/f/s!kv-store-demo',
    submissionType: 'group',
    createdBy: 'admin-1',
    assignedTo: ['student-1', 'student-2', 'student-5'],
    createdAt: offsetIso(-10, 9, 0),
  },
  {
    id: 'asgn-6',
    courseId: 'course-3',
    title: 'Exploratory Data Analysis: Urban Mobility',
    description:
      'Clean and analyze the provided bike-share dataset. Include at least four visualizations and a markdown summary of key findings.',
    deadline: offsetIso(2, 17, 0),
    oneDriveLink: 'https://1drv.ms/f/s!eda-mobility-demo',
    submissionType: 'individual',
    createdBy: 'admin-2',
    assignedTo: ['student-3', 'student-4', 'student-5'],
    createdAt: offsetIso(-6, 10, 0),
  },
  {
    id: 'asgn-7',
    courseId: 'course-3',
    title: 'Group Model Evaluation Report',
    description:
      'Compare logistic regression, random forest, and gradient boosting on the churn dataset. Upload the notebook and slide deck.',
    deadline: offsetIso(8, 17, 0),
    oneDriveLink: 'https://1drv.ms/f/s!model-eval-group',
    submissionType: 'group',
    createdBy: 'admin-2',
    assignedTo: ['student-3', 'student-4', 'student-5'],
    createdAt: offsetIso(-2, 15, 0),
  },
];

export const SEED_GROUPS: Group[] = [
  {
    id: 'group-1',
    courseId: 'course-1',
    name: 'Team Alpha',
    leaderId: 'student-1',
    memberIds: ['student-1', 'student-2'],
  },
  {
    id: 'group-2',
    courseId: 'course-3',
    name: 'Data Crafters',
    leaderId: 'student-3',
    memberIds: ['student-3', 'student-4'],
  },
];

export const SEED_ACKNOWLEDGEMENTS: Acknowledgement[] = [
  {
    id: 'ack-1',
    assignmentId: 'asgn-1',
    studentId: 'student-1',
    acknowledgedBy: 'student-1',
    acknowledgedAt: offsetIso(-2, 14, 20),
    isLate: false,
    approvalStatus: 'approved',
    submittedFileUrl: 'https://1drv.ms/u/s!aarav-react-hooks',
  },
  {
    id: 'ack-2',
    assignmentId: 'asgn-2',
    studentId: 'student-1',
    acknowledgedBy: 'student-1',
    acknowledgedAt: offsetIso(-3, 16, 10),
    isLate: false,
    approvalStatus: 'approved',
  },
  {
    id: 'ack-3',
    assignmentId: 'asgn-2',
    studentId: 'student-2',
    acknowledgedBy: 'student-2',
    acknowledgedAt: offsetIso(0, 10, 15),
    isLate: true,
    approvalStatus: 'pending_approval',
    submittedFileUrl: 'https://1drv.ms/u/s!maya-openapi-spec',
  },
  {
    id: 'ack-4',
    assignmentId: 'asgn-6',
    studentId: 'student-3',
    acknowledgedBy: 'student-3',
    acknowledgedAt: offsetIso(-1, 11, 45),
    isLate: false,
    approvalStatus: 'approved',
  },
  {
    id: 'ack-5',
    assignmentId: 'asgn-3',
    groupId: 'group-1',
    acknowledgedBy: 'student-1',
    acknowledgedAt: offsetIso(-1, 15, 30),
    isLate: false,
    approvalStatus: 'approved',
  },
];

export const SEED_SUBMISSIONS: SubmissionMap = {
  'asgn-1': {
    'student-1': {
      submittedAt: offsetIso(-2, 14, 20),
      isLate: false,
      approvalStatus: 'approved',
      submittedFileUrl: 'https://1drv.ms/u/s!aarav-react-hooks',
    },
  },
  'asgn-2': {
    'student-1': {
      submittedAt: offsetIso(-3, 16, 10),
      isLate: false,
      approvalStatus: 'approved',
    },
    'student-2': {
      submittedAt: offsetIso(0, 10, 15),
      isLate: true,
      approvalStatus: 'pending_approval',
      submittedFileUrl: 'https://1drv.ms/u/s!maya-openapi-spec',
    },
  },
  'asgn-6': {
    'student-3': {
      submittedAt: offsetIso(-1, 11, 45),
      isLate: false,
      approvalStatus: 'approved',
    },
  },
};
