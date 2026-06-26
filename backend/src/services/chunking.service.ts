import { IMemoryChunkMetadata } from '../types/memory.types';

export interface ChunkResult {
  text: string;
  metadata: IMemoryChunkMetadata;
}

export class ChunkingService {
  /**
   * Chunks structured parsed resume data into highly cohesive semantic blocks
   */
  chunkResume(parsedData: any, resumeId: string): ChunkResult[] {
    const chunks: ChunkResult[] = [];

    // 1. Profile / Summary Chunk
    const profileParts = [
      `Candidate Profile: ${parsedData.name || 'Anonymous'}`,
      parsedData.location ? `Location: ${parsedData.location}` : '',
      parsedData.email ? `Email: ${parsedData.email}` : '',
      parsedData.phone ? `Phone: ${parsedData.phone}` : '',
      parsedData.linkedinUrl ? `LinkedIn: ${parsedData.linkedinUrl}` : '',
      parsedData.githubUrl ? `GitHub: ${parsedData.githubUrl}` : '',
    ].filter(Boolean);

    if (profileParts.length > 1) {
      chunks.push({
        text: profileParts.join('\n'),
        metadata: {
          section: 'summary',
          resumeId,
        },
      });
    }

    // 2. Technical Skills Chunk
    if (parsedData.skills && parsedData.skills.length > 0) {
      chunks.push({
        text: `Technical Skills & Expertise:\n${parsedData.skills.join(', ')}`,
        metadata: {
          section: 'skills',
          resumeId,
        },
      });
    }

    // 3. Experience Chunks (one chunk per job to maintain context integrity)
    if (parsedData.experience && parsedData.experience.length > 0) {
      parsedData.experience.forEach((exp: any) => {
        const descText = Array.isArray(exp.description)
          ? exp.description.map((d: string) => `- ${d}`).join('\n')
          : exp.description || '';
        const techText = exp.technologies && exp.technologies.length > 0
          ? `Technologies Used: ${exp.technologies.join(', ')}`
          : '';

        const text = [
          `Professional Experience at ${exp.company || 'Unknown Company'}:`,
          `Role: ${exp.role || 'Software Engineer'}`,
          `Duration: ${exp.startDate || 'N/A'} - ${exp.endDate || 'Present'}`,
          descText ? `Responsibilities & Accomplishments:\n${descText}` : '',
          techText,
        ].filter(Boolean).join('\n');

        chunks.push({
          text,
          metadata: {
            section: 'experience',
            resumeId,
            companyName: exp.company,
          },
        });
      });
    }

    // 4. Project Chunks (one chunk per project)
    if (parsedData.projects && parsedData.projects.length > 0) {
      parsedData.projects.forEach((proj: any) => {
        const techText = proj.technologies && proj.technologies.length > 0
          ? `Technologies Used: ${proj.technologies.join(', ')}`
          : '';
        const links = [
          proj.githubUrl ? `GitHub: ${proj.githubUrl}` : '',
          proj.liveUrl ? `Live Demo: ${proj.liveUrl}` : '',
        ].filter(Boolean).join(', ');

        const text = [
          `Project: ${proj.name || 'Unnamed Project'}`,
          `Description: ${proj.description || 'No description provided.'}`,
          techText,
          links ? `Links: ${links}` : '',
        ].filter(Boolean).join('\n');

        chunks.push({
          text,
          metadata: {
            section: 'projects',
            resumeId,
            projectName: proj.name,
          },
        });
      });
    }

    // 5. Education Chunks (one chunk per education)
    if (parsedData.education && parsedData.education.length > 0) {
      parsedData.education.forEach((edu: any) => {
        const text = [
          `Education at ${edu.institution || 'Unknown Institution'}:`,
          `Degree: ${edu.degree || 'Degree'}${edu.fieldOfStudy ? ` in ${edu.fieldOfStudy}` : ''}`,
          `Timeline: ${edu.startYear || 'N/A'} - ${edu.endYear || 'N/A'}`,
          edu.gpa ? `GPA: ${edu.gpa}` : '',
        ].filter(Boolean).join('\n');

        chunks.push({
          text,
          metadata: {
            section: 'education',
            resumeId,
            institution: edu.institution,
            degree: edu.degree,
          },
        });
      });
    }

    // 6. Certifications Chunk
    if (parsedData.certifications && parsedData.certifications.length > 0) {
      const certList = parsedData.certifications.map((cert: any) => {
        return `- ${cert.name || 'Certification'} issued by ${cert.issuer || 'Unknown Issuer'}${cert.year ? ` (${cert.year})` : ''}`;
      }).join('\n');

      chunks.push({
        text: `Professional Certifications:\n${certList}`,
        metadata: {
          section: 'certifications',
          resumeId,
        },
      });
    }

    return chunks;
  }

  /**
   * Generically chunks a raw string using sliding window character-based separation
   */
  chunkText(text: string, chunkSize = 500, overlap = 100): string[] {
    const cleaned = text.replace(/\s+/g, ' ').trim();
    if (cleaned.length <= chunkSize) return [cleaned];

    const chunks: string[] = [];
    let start = 0;

    while (start < cleaned.length) {
      let end = start + chunkSize;

      // Try not to split words
      if (end < cleaned.length) {
        const lastSpace = cleaned.lastIndexOf(' ', end);
        if (lastSpace > start + chunkSize / 2) {
          end = lastSpace;
        }
      }

      chunks.push(cleaned.slice(start, end).trim());
      start = end - overlap;

      // Safety check to prevent infinite loops
      if (start >= cleaned.length - overlap) {
        break;
      }
    }

    return chunks;
  }
}

export const chunkingService = new ChunkingService();
