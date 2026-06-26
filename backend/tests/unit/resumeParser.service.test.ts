import { resumeParserService } from '../../src/services/resumeParser.service';
import { PDFParse } from 'pdf-parse';
import mammoth from 'mammoth';

// ─── Mocks ─────────────────────────────────────────────────────────────────────
jest.mock('pdf-parse', () => {
  const mockGetText = jest.fn().mockResolvedValue({
    text: `John Doe
john@example.com
Phone: +1 555 123 4567
Location: San Francisco, CA
linkedin.com/in/johndoe
github.com/johndoe

Skills:
javascript, typescript, node.js, AWS, React, Python

Education:
Bachelor of Science in Computer Science from Stanford University (2018-2022)

Work Experience:
Google
2022-present Software Engineer
- Built production APIs using Node.js and AWS lambda
- Optimized database queries

Projects:
Awesome Project
- Created a full stack SaaS using React and Tailwind CSS
- GitHub: https://github.com/johndoe/awesome-project

Certifications:
AWS Certified Solutions Architect – Associate by AWS (2023)`,
  });

  return {
    PDFParse: jest.fn().mockImplementation(() => ({
      getText: mockGetText,
    })),
  };
});

jest.mock('mammoth', () => ({
  extractRawText: jest.fn().mockResolvedValue({
    value: `John Doe
john@example.com
Phone: 555-123-4567
Location: San Francisco, CA
linkedin.com/in/johndoe
github.com/johndoe

Skills:
javascript, typescript, node.js, AWS, React, Python

Education:
Bachelor of Science in Computer Science from Stanford University (2018-2022)

Work Experience:
Google
2022-present Software Engineer
- Built production APIs using Node.js and AWS lambda
- Optimized database queries

Projects:
Awesome Project
- Created a full stack SaaS using React and Tailwind CSS
- GitHub: https://github.com/johndoe/awesome-project

Certifications:
AWS Certified Solutions Architect – Associate by AWS (2023)`,
  }),
}));

describe('ResumeParserService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('parseResume() for PDF', () => {
    it('should parse PDF content and extract structured fields', async () => {
      const buffer = Buffer.from('dummy pdf content');
      const result = await resumeParserService.parseResume(buffer, 'pdf');

      expect(PDFParse).toHaveBeenCalledTimes(1);
      expect(result.name).toBe('John Doe');
      expect(result.email).toBe('john@example.com');
      expect(result.phone).toBe('+1 555 123 4567');
      expect(result.location).toBe('San Francisco, CA');
      expect(result.linkedinUrl).toBe('https://www.linkedin.com/in/johndoe');
      expect(result.githubUrl).toBe('https://github.com/johndoe');
      expect(result.skills).toContain('TypeScript');
      expect(result.skills).toContain('Node.js');
      expect(result.skills).toContain('AWS');
      expect(result.education).toHaveLength(1);
      expect(result.education[0].institution).toContain('Stanford University');
      expect(result.education[0].degree).toContain('Bachelor');
      expect(result.experience).toHaveLength(1);
      expect(result.experience[0].company).toBe('Google');
      expect(result.experience[0].role).toBe('Software Engineer');
      expect(result.projects).toHaveLength(1);
      expect(result.projects[0].name).toBe('Awesome Project');
      expect(result.certifications).toHaveLength(1);
      expect(result.certifications[0].name).toContain('AWS Certified Solutions Architect');
    });
  });

  describe('parseResume() for DOCX', () => {
    it('should parse DOCX content and extract structured fields', async () => {
      const buffer = Buffer.from('dummy docx content');
      const result = await resumeParserService.parseResume(buffer, 'docx');

      expect(mammoth.extractRawText).toHaveBeenCalledTimes(1);
      expect(result.name).toBe('John Doe');
      expect(result.email).toBe('john@example.com');
      expect(result.skills).toContain('TypeScript');
      expect(result.skills).toContain('Node.js');
      expect(result.education).toHaveLength(1);
      expect(result.experience).toHaveLength(1);
    });
  });
});
