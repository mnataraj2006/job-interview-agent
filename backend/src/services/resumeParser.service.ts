import { PDFParse } from 'pdf-parse';
import mammoth from 'mammoth';
import {
  ParsedResumeData,
  ParsedEducation,
  ParsedExperience,
  ParsedProject,
  ParsedCertification,
} from '../types/resume.types';
import { logger } from '../utils/logger';

// ─── Skill Taxonomy ────────────────────────────────────────────────────────────
// Organized by category for future extensibility.
// All entries are lowercase for case-insensitive matching.
const SKILL_TAXONOMY: Record<string, string[]> = {
  languages: [
    'c', 'c++', 'c#', 'java', 'python', 'javascript', 'typescript', 'go', 'golang',
    'rust', 'swift', 'kotlin', 'php', 'ruby', 'scala', 'r', 'matlab', 'bash',
    'shell', 'powershell', 'dart', 'lua', 'haskell', 'elixir', 'clojure',
  ],
  web_frontend: [
    'html', 'css', 'react', 'react.js', 'vue', 'vue.js', 'angular', 'svelte',
    'next.js', 'nuxt.js', 'gatsby', 'tailwind', 'tailwindcss', 'bootstrap',
    'sass', 'scss', 'less', 'redux', 'zustand', 'webpack', 'vite', 'babel',
    'jquery', 'framer motion', 'styled components', 'material ui', 'chakra ui',
  ],
  web_backend: [
    'node.js', 'node', 'express', 'express.js', 'fastapi', 'django', 'flask',
    'spring', 'spring boot', 'laravel', 'rails', 'ruby on rails', 'asp.net',
    'nest.js', 'nestjs', 'graphql', 'rest', 'restful', 'grpc', 'websocket',
    'socket.io', 'microservices', 'kafka', 'rabbitmq', 'celery',
  ],
  database: [
    'mongodb', 'mongoose', 'mysql', 'postgresql', 'postgres', 'sqlite',
    'redis', 'cassandra', 'dynamodb', 'firebase', 'firestore', 'elasticsearch',
    'neo4j', 'oracle', 'sql server', 'mssql', 'mariadb', 'influxdb', 'supabase',
  ],
  cloud: [
    'aws', 'amazon web services', 'azure', 'gcp', 'google cloud', 'heroku',
    'vercel', 'netlify', 'digitalocean', 'cloudflare', 'linode', 'vultr',
    'ec2', 's3', 'lambda', 'rds', 'cloudfront', 'ecs', 'eks', 'fargate',
    'terraform', 'cloudformation', 'pulumi',
  ],
  devops: [
    'docker', 'kubernetes', 'k8s', 'jenkins', 'github actions', 'gitlab ci',
    'circleci', 'travis ci', 'ansible', 'nginx', 'apache', 'linux', 'unix',
    'ci/cd', 'devops', 'helm', 'prometheus', 'grafana', 'elk stack',
  ],
  tools: [
    'git', 'github', 'gitlab', 'bitbucket', 'jira', 'confluence', 'postman',
    'swagger', 'figma', 'adobe xd', 'vs code', 'intellij', 'eclipse', 'vim',
    'agile', 'scrum', 'kanban', 'tdd', 'bdd', 'jest', 'mocha', 'pytest',
    'junit', 'selenium', 'cypress', 'playwright',
  ],
  ml_ai: [
    'machine learning', 'deep learning', 'neural networks', 'tensorflow',
    'pytorch', 'keras', 'scikit-learn', 'pandas', 'numpy', 'matplotlib',
    'opencv', 'nlp', 'computer vision', 'llm', 'openai', 'langchain',
    'hugging face', 'transformers', 'reinforcement learning',
  ],
};

// Flatten all skills into a Set for fast lookup
const ALL_SKILLS = new Set<string>(Object.values(SKILL_TAXONOMY).flat());

// ─── Regex Patterns ────────────────────────────────────────────────────────────
const PATTERNS = {
  email: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
  phone: /(\+?[\d][\d\s\-().]{7,}[\d])/g,
  github: /(?:github\.com\/|github:\s*)([a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_.-]+)?)/gi,
  linkedin: /(?:linkedin\.com\/in\/)([a-zA-Z0-9_-]+)/gi,
  url: /https?:\/\/(?:www\.)?[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b(?:[-a-zA-Z0-9()@:%_+.~#?&/=]*)/gi,
};

// ─── Section Header Detection ──────────────────────────────────────────────────
const SECTION_HEADERS = {
  skills: /^(skills?|technical skills?|core competencies|technologies|tech stack|programming languages?)/i,
  experience: /^(experience|work experience|professional experience|employment|career history)/i,
  education: /^(education|academic background|qualifications?|degrees?)/i,
  projects: /^(projects?|personal projects?|side projects?|portfolio|notable projects?)/i,
  certifications: /^(certifications?|licenses?|credentials?|achievements?|awards?)/i,
};

// ─── Resume Parser Service ─────────────────────────────────────────────────────
export class ResumeParserService {

  // ── Public: Parse Resume Buffer ────────────────────────────────────────────────
  async parseResume(buffer: Buffer, fileType: 'pdf' | 'docx'): Promise<ParsedResumeData> {
    logger.info(`Parsing resume: type=${fileType}, size=${buffer.length} bytes`);

    let rawText: string;

    if (fileType === 'pdf') {
      rawText = await this.parsePdf(buffer);
    } else {
      rawText = await this.parseDocx(buffer);
    }

    const parsed = this.extractStructuredData(rawText);
    logger.info(`Resume parsed: ${parsed.skills.length} skills, ${parsed.projects.length} projects, ${parsed.experience.length} experience entries`);

    return parsed;
  }

  // ── PDF Parser ────────────────────────────────────────────────────────────────
  private async parsePdf(buffer: Buffer): Promise<string> {
    const parser = new PDFParse(new Uint8Array(buffer));
    const data = await parser.getText();
    return data.text;
  }

  // ── DOCX Parser ────────────────────────────────────────────────────────────────
  private async parseDocx(buffer: Buffer): Promise<string> {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }

  // ── Extract Structured Data From Raw Text ──────────────────────────────────────
  private extractStructuredData(rawText: string): ParsedResumeData {
    const lines = rawText
      .split('\n')
      .map(l => l.trim())
      .filter(l => l.length > 0);

    return {
      name: this.extractName(lines),
      email: this.extractEmail(rawText),
      phone: this.extractPhone(rawText),
      location: this.extractLocation(lines),
      linkedinUrl: this.extractLinkedIn(rawText),
      githubUrl: this.extractGitHub(rawText),
      skills: this.extractSkills(rawText),
      education: this.extractEducation(lines),
      experience: this.extractExperience(lines),
      projects: this.extractProjects(lines, rawText),
      certifications: this.extractCertifications(lines),
      rawText: rawText.substring(0, 10000), // Cap raw text stored in DB
    };
  }

  // ── Name Extraction ────────────────────────────────────────────────────────────
  private extractName(lines: string[]): string {
    // First non-empty line of a resume is typically the name
    // Filter out obvious non-names (emails, phone numbers, headings)
    for (const line of lines.slice(0, 5)) {
      const isEmail = PATTERNS.email.test(line);
      const isPhone = /^\+?[\d\s\-()]{7,}$/.test(line);
      const hasUrl = /http|www\.|@/.test(line);
      const isHeader = /resume|curriculum vitae|cv/i.test(line);
      const wordCount = line.split(/\s+/).length;

      // Reset regex lastIndex
      PATTERNS.email.lastIndex = 0;

      if (!isEmail && !isPhone && !hasUrl && !isHeader && wordCount <= 5 && wordCount >= 1) {
        return line;
      }
    }
    return '';
  }

  // ── Email Extraction ───────────────────────────────────────────────────────────
  private extractEmail(text: string): string {
    const matches = text.match(PATTERNS.email);
    // Reset lastIndex
    PATTERNS.email.lastIndex = 0;
    return matches?.[0] ?? '';
  }

  // ── Phone Extraction ───────────────────────────────────────────────────────────
  private extractPhone(text: string): string {
    const matches = text.match(PATTERNS.phone);
    if (!matches) return '';
    // Return the first match that looks like a real phone (>= 7 digits)
    const phone = matches.find(m => m.replace(/\D/g, '').length >= 7);
    return phone?.trim() ?? '';
  }

  // ── Location Extraction ────────────────────────────────────────────────────────
  private extractLocation(lines: string[]): string {
    // Look for location patterns in first 10 lines
    const locationPattern = /[A-Za-z\s]+,\s*[A-Za-z\s]+(?:,\s*[A-Za-z\s]+)?/;
    for (const line of lines.slice(0, 10)) {
      if (locationPattern.test(line) && !line.includes('@') && line.split(',').length <= 4) {
        const hasDigits = /\d{5}/.test(line); // zip code
        const hasComma = line.includes(',');
        if (hasComma || hasDigits) {
          return line.replace(/^location:\s*/i, '').trim();
        }
      }
    }
    return '';
  }

  // ── LinkedIn Extraction ────────────────────────────────────────────────────────
  private extractLinkedIn(text: string): string | null {
    const match = text.match(/linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
    return match ? `https://www.${match[0]}` : null;
  }

  // ── GitHub Extraction ──────────────────────────────────────────────────────────
  private extractGitHub(text: string): string | null {
    const match = text.match(/github\.com\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_.-]+)?/i);
    return match ? `https://${match[0]}` : null;
  }

  // ── Skill Extraction Engine ────────────────────────────────────────────────────
  private extractSkills(text: string): string[] {
    const textLower = text.toLowerCase();
    const foundSkills = new Set<string>();

    for (const skill of ALL_SKILLS) {
      // Word boundary check to avoid partial matches (e.g., "C" in "Computer")
      const pattern = new RegExp(
        `(?<![a-zA-Z])${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-zA-Z])`,
        'i',
      );
      if (pattern.test(textLower)) {
        // Normalize: return proper casing from taxonomy
        const properName = this.getProperSkillName(skill);
        foundSkills.add(properName);
      }
    }

    return Array.from(foundSkills).sort();
  }

  private getProperSkillName(skillLower: string): string {
    // Proper casing map for well-known skills
    const properCasing: Record<string, string> = {
      'javascript': 'JavaScript',
      'typescript': 'TypeScript',
      'node.js': 'Node.js',
      'node': 'Node.js',
      'express.js': 'Express.js',
      'express': 'Express.js',
      'react.js': 'React',
      'react': 'React',
      'vue.js': 'Vue.js',
      'vue': 'Vue.js',
      'next.js': 'Next.js',
      'nest.js': 'NestJS',
      'nestjs': 'NestJS',
      'mongodb': 'MongoDB',
      'mongoose': 'Mongoose',
      'postgresql': 'PostgreSQL',
      'postgres': 'PostgreSQL',
      'mysql': 'MySQL',
      'aws': 'AWS',
      'gcp': 'GCP',
      'azure': 'Azure',
      'docker': 'Docker',
      'kubernetes': 'Kubernetes',
      'k8s': 'Kubernetes',
      'github': 'GitHub',
      'gitlab': 'GitLab',
      'graphql': 'GraphQL',
      'redis': 'Redis',
      'python': 'Python',
      'java': 'Java',
      'c++': 'C++',
      'c#': 'C#',
      'golang': 'Go',
      'go': 'Go',
      'tailwindcss': 'Tailwind CSS',
      'tailwind': 'Tailwind CSS',
    };
    return properCasing[skillLower] ?? skillLower.charAt(0).toUpperCase() + skillLower.slice(1);
  }

  // ── Education Extraction ───────────────────────────────────────────────────────
  private extractEducation(lines: string[]): ParsedEducation[] {
    const educations: ParsedEducation[] = [];
    let inSection = false;
    const sectionLines: string[] = [];

    for (const line of lines) {
      if (SECTION_HEADERS.education.test(line)) {
        inSection = true;
        continue;
      }
      if (inSection && Object.values(SECTION_HEADERS).some(h => h !== SECTION_HEADERS.education && h.test(line))) {
        inSection = false;
      }
      if (inSection) sectionLines.push(line);
    }

    // Simple heuristic: look for degree keywords
    const degreePattern = /\b(bachelor|master|b\.?s\.?|m\.?s\.?|b\.?e\.?|m\.?e\.?|b\.?tech|m\.?tech|phd|ph\.d|mba|associate|diploma)\b/i;
    const yearPattern = /\b(19|20)\d{2}\b/g;

    for (let i = 0; i < sectionLines.length; i++) {
      const line = sectionLines[i];
      if (degreePattern.test(line) || (i > 0 && /university|college|institute|school/i.test(line))) {
        const years = [...sectionLines.slice(Math.max(0, i - 1), i + 3).join(' ').matchAll(yearPattern)];
        educations.push({
          institution: this.findNearbyLine(sectionLines, i, /university|college|institute|school|academy/i) ?? '',
          degree: this.extractDegreeType(line),
          fieldOfStudy: this.extractFieldOfStudy(line),
          startYear: years[0]?.[0] ?? '',
          endYear: years[1]?.[0] ?? years[0]?.[0] ?? '',
        });
      }
    }

    return educations.slice(0, 5); // Cap at 5
  }

  private extractDegreeType(line: string): string {
    const match = line.match(/\b(bachelor of [a-z ]+|master of [a-z ]+|b\.?s\.?|m\.?s\.?|b\.?e\.?|m\.?e\.?|b\.?tech|m\.?tech|phd|ph\.d|mba|associate|diploma)\b/i);
    return match?.[0] ?? '';
  }

  private extractFieldOfStudy(line: string): string {
    const match = line.match(/(?:in|of)\s+([a-zA-Z\s&]+?)(?:\s*[-,]|\s*$)/i);
    return match?.[1]?.trim() ?? '';
  }

  private findNearbyLine(lines: string[], index: number, pattern: RegExp): string | null {
    for (let i = Math.max(0, index - 2); i <= Math.min(lines.length - 1, index + 2); i++) {
      if (pattern.test(lines[i])) return lines[i];
    }
    return null;
  }

  // ── Experience Extraction ──────────────────────────────────────────────────────
  private extractExperience(lines: string[]): ParsedExperience[] {
    const experiences: ParsedExperience[] = [];
    let inSection = false;
    const sectionLines: string[] = [];

    for (const line of lines) {
      if (SECTION_HEADERS.experience.test(line)) {
        inSection = true;
        continue;
      }
      if (inSection && Object.values(SECTION_HEADERS).some(h => h !== SECTION_HEADERS.experience && h.test(line))) {
        inSection = false;
      }
      if (inSection) sectionLines.push(line);
    }

    const datePattern = /\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*\d{4}|\d{4}\s*[-–]\s*(?:\d{4}|present|current)/i;
    const bulletPattern = /^[•·▪▸►\-*]\s+/;

    let currentExp: Partial<ParsedExperience> | null = null;

    for (let i = 0; i < sectionLines.length; i++) {
      const line = sectionLines[i];

      if (datePattern.test(line) || (line.length > 5 && !bulletPattern.test(line) && i > 0)) {
        if (currentExp?.company && currentExp.role) {
          experiences.push(this.finalizeExperience(currentExp));
        }

        if (datePattern.test(line)) {
          const dateMatch = line.match(/(\d{4})\s*[-–]\s*(\d{4}|present|current)/i);
          currentExp = {
            company: sectionLines[i - 1] ?? '',
            role: (line.replace(datePattern, '').trim() || sectionLines[i + 1]) ?? '',
            startDate: dateMatch?.[1] ?? '',
            endDate: dateMatch?.[2] ?? '',
            description: [],
            technologies: [],
          };
        }
      } else if (bulletPattern.test(line) && currentExp) {
        const cleanBullet = line.replace(bulletPattern, '').trim();
        currentExp.description = currentExp.description ?? [];
        currentExp.description.push(cleanBullet);
      }
    }

    if (currentExp?.company) {
      experiences.push(this.finalizeExperience(currentExp));
    }

    return experiences.slice(0, 10);
  }

  private finalizeExperience(exp: Partial<ParsedExperience>): ParsedExperience {
    return {
      company: exp.company ?? '',
      role: exp.role ?? '',
      startDate: exp.startDate ?? '',
      endDate: exp.endDate ?? '',
      description: exp.description ?? [],
      technologies: exp.technologies ?? [],
    };
  }

  // ── Project Extraction ─────────────────────────────────────────────────────────
  private extractProjects(lines: string[], rawText: string): ParsedProject[] {
    const projects: ParsedProject[] = [];
    let inSection = false;
    const sectionLines: string[] = [];

    for (const line of lines) {
      if (SECTION_HEADERS.projects.test(line)) {
        inSection = true;
        continue;
      }
      if (inSection && Object.values(SECTION_HEADERS).some(h => h !== SECTION_HEADERS.projects && h.test(line))) {
        inSection = false;
      }
      if (inSection) sectionLines.push(line);
    }

    // Extract GitHub links from full text
    const githubLinks = [...rawText.matchAll(/https?:\/\/github\.com\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_.-]+/gi)].map(m => m[0]);
    const liveLinks = [...rawText.matchAll(/https?:\/\/(?!github\.com)[a-zA-Z0-9_-]+\.[a-zA-Z]{2,}(?:\/[^\s]*)?\b/gi)].map(m => m[0]);

    let linkIndex = 0;
    let liveIndex = 0;

    for (let i = 0; i < sectionLines.length; i++) {
      const line = sectionLines[i];

      // New project starts with a bold-ish short line or bullet
      if (line.length > 3 && line.length < 80 && !line.startsWith('•') && !line.startsWith('-')) {
        const techLine = sectionLines[i + 1] ?? '';
        const extractedTechs = this.extractSkills(techLine + ' ' + (sectionLines[i + 2] ?? ''));

        projects.push({
          name: line,
          description: sectionLines[i + 1] ?? '',
          technologies: extractedTechs.slice(0, 10),
          githubUrl: githubLinks[linkIndex++] ?? null,
          liveUrl: liveLinks[liveIndex++] ?? null,
        });

        if (projects.length >= 10) break;
      }
    }

    return projects;
  }

  // ── Certification Extraction ───────────────────────────────────────────────────
  private extractCertifications(lines: string[]): ParsedCertification[] {
    const certs: ParsedCertification[] = [];
    let inSection = false;

    for (const line of lines) {
      if (SECTION_HEADERS.certifications.test(line)) {
        inSection = true;
        continue;
      }
      if (inSection && Object.values(SECTION_HEADERS).some(h => h !== SECTION_HEADERS.certifications && h.test(line))) {
        inSection = false;
      }
      if (inSection && line.length > 3) {
        const yearMatch = line.match(/\b(19|20)\d{2}\b/);
        const issuerMatch = line.match(/(?:by|from|issued by|–|-)\s+(.+?)(?:\s*,|\s*\(|\s*\d{4}|$)/i);

        certs.push({
          name: line.replace(/\s*[-–|]\s*(aws|google|microsoft|oracle|cisco|pmi|comptia|meta|linkedin).*/i, '').trim(),
          issuer: issuerMatch?.[1]?.trim() ?? this.extractIssuer(line),
          year: yearMatch?.[0] ?? '',
        });

        if (certs.length >= 10) break;
      }
    }

    return certs;
  }

  private extractIssuer(line: string): string {
    const issuers = ['AWS', 'Google', 'Microsoft', 'Oracle', 'Cisco', 'PMI', 'CompTIA', 'Meta', 'LinkedIn', 'Coursera', 'Udemy'];
    for (const issuer of issuers) {
      if (line.toLowerCase().includes(issuer.toLowerCase())) return issuer;
    }
    return '';
  }
}

export const resumeParserService = new ResumeParserService();
