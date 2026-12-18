export type ContributorTone = 'cyan' | 'emerald';

export interface Contributor {
  initials: string;
  tone: ContributorTone;
  name: string;
  role: string;
  roleClass: string;
  /** Short bio shown on the contributor card. */
  bio: string;
  /** Extended description shown in the profile dossier window. */
  dossier: string;
  areas: readonly string[];
  responsibilities: readonly string[];
  status: string;
  statusClass: string;
  nodeId: string;
  access: string;
}

export const SPOTLIGHT_STYLE = {
  backgroundColor: 'rgba(255, 255, 255, 0.04)',
  backdropFilter: 'blur(16px) saturate(120%)',
  WebkitBackdropFilter: 'blur(16px) saturate(120%)',
} as const;

export const MEMBERS: readonly Contributor[] = [
  {
    initials: 'ROOT',
    tone: 'cyan',
    name: 'Anagh Barnwal',
    role: 'Founder & Systems Architect',
    roleClass: 'text-cyan-400',
    bio: 'Oversees the complete AntherOS distribution architectural strategy. Manages Pop!_OS core base mapping integrations, low-latency display performance scheduling, custom kernel configurations, and distribution system image compiles.',
    dossier:
      'Directs the complete AntherOS distribution strategy — from Pop!_OS core base mapping and low-latency display scheduling to custom kernel configurations and final system image compiles. Every architectural decision in the pipeline passes through this node.',
    areas: ['Linux Architecture', 'Kernel Performance Tuning', 'C / Rust', 'ISO Production'],
    responsibilities: [
      'Owns core architecture and Pop!_OS base mapping',
      'Tunes kernel, driver and compositor performance',
      'Compiles and ships production distribution ISO images',
    ],
    status: 'Online / Active Lead',
    statusClass: 'text-cyan-400',
    nodeId: 'ROOT-01',
    access: 'Core Maintainer',
  },
  {
    initials: 'DOCS',
    tone: 'emerald',
    name: 'Deepjyoti',
    role: 'Lead Technical Documenter',
    roleClass: 'text-teal-400',
    bio: 'Engineers user-facing documentation assets. Translates system operational metrics and distribution notes into clear, production-ready Markdown assets, structured repository blueprints, and detailed architecture asset files (`README.md`, wikis, and system notes).',
    dossier:
      'Engineers the documentation layer that keeps the distribution understandable. Translates system operational metrics and release notes into clear, production-ready Markdown assets, structured repository blueprints and detailed architecture files across READMEs, wikis and system notes.',
    areas: ['Markdown Architectures', 'Repository Blueprinting', 'Technical Writing', 'Asset Management'],
    responsibilities: [
      'Maintains README, wiki and documentation pipelines',
      'Translates release metrics into structured Markdown assets',
      'Manages repository blueprints and architecture layouts',
    ],
    status: 'Document Pipeline Verified',
    statusClass: 'text-emerald-400',
    nodeId: 'DOCS-02',
    access: 'Documentation Lead',
  },
];
