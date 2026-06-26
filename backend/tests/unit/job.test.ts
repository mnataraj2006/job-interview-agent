import { jobService, JOB_PRIORITIES } from '../../src/services/job.service';
import { QueueFactory } from '../../src/config/bullmq.config';
import { JobExecutionModel } from '../../src/models/jobExecution.model';

// Mock BullMQ Queue
jest.mock('bullmq', () => {
  return {
    Queue: jest.fn().mockImplementation((name) => {
      return {
        name,
        add: jest.fn().mockResolvedValue({ id: 'mocked-job-id' }),
        getJob: jest.fn(),
        close: jest.fn(),
      };
    }),
  };
});

// Mock JobExecutionModel
jest.mock('../../src/models/jobExecution.model', () => {
  return {
    JobExecutionModel: {
      create: jest.fn(),
      findOne: jest.fn(),
      find: jest.fn().mockReturnThis(),
      sort: jest.fn(),
    },
  };
});

describe('JobService Unit Tests', () => {
  const userId = 'user_123';
  const mockJobId = 'mocked-uuid-1234';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('initializeQueues()', () => {
    it('should initialize all 5 queues correctly', () => {
      const createQueueSpy = jest.spyOn(QueueFactory, 'createQueue');
      jobService.initializeQueues();

      expect(createQueueSpy).toHaveBeenCalledWith('resume');
      expect(createQueueSpy).toHaveBeenCalledWith('interview');
      expect(createQueueSpy).toHaveBeenCalledWith('analytics');
      expect(createQueueSpy).toHaveBeenCalledWith('report');
      expect(createQueueSpy).toHaveBeenCalledWith('email');
    });
  });

  describe('enqueueResumeJob()', () => {
    it('should create database trace and add resume processing job to queue', async () => {
      const resumeId = 'resume_555';
      const fileUrl = 'https://cloudinary.com/resume.pdf';
      const fileType = 'pdf';
      const mockTraceDoc = { jobId: mockJobId, status: 'PENDING' };

      (JobExecutionModel.create as jest.Mock).mockResolvedValue(mockTraceDoc);
      const mockQueue = QueueFactory.getQueue('resume');
      const addSpy = jest.spyOn(mockQueue, 'add');

      const result = await jobService.enqueueResumeJob(userId, resumeId, fileUrl, fileType);

      expect(JobExecutionModel.create).toHaveBeenCalledWith({
        userId,
        queueName: 'resume',
        jobId: expect.any(String),
        status: 'PENDING',
      });
      expect(addSpy).toHaveBeenCalledWith(
        'process',
        { userId, resumeId, fileUrl, fileType },
        { jobId: expect.any(String), priority: JOB_PRIORITIES.MEDIUM }
      );
      expect(result).toBe(mockTraceDoc);
    });
  });

  describe('enqueueInterviewJob()', () => {
    it('should add grading job to queue with high priority', async () => {
      const sessionId = 'session_777';
      const questionId = 'q_888';
      const answerText = 'This is a sample technical interview answer.';
      const mockTraceDoc = { jobId: mockJobId, status: 'PENDING' };

      (JobExecutionModel.create as jest.Mock).mockResolvedValue(mockTraceDoc);
      const mockQueue = QueueFactory.getQueue('interview');
      const addSpy = jest.spyOn(mockQueue, 'add');

      const result = await jobService.enqueueInterviewJob(userId, sessionId, questionId, answerText);

      expect(JobExecutionModel.create).toHaveBeenCalledWith({
        userId,
        queueName: 'interview',
        jobId: expect.any(String),
        status: 'PENDING',
      });
      expect(addSpy).toHaveBeenCalledWith(
        'evaluate',
        { userId, sessionId, questionId, answerText },
        { jobId: expect.any(String), priority: JOB_PRIORITIES.HIGH }
      );
      expect(result).toBe(mockTraceDoc);
    });
  });

  describe('enqueueAnalyticsJob()', () => {
    it('should queue analytics calculation task', async () => {
      const mockTraceDoc = { jobId: mockJobId, status: 'PENDING' };

      (JobExecutionModel.create as jest.Mock).mockResolvedValue(mockTraceDoc);
      const mockQueue = QueueFactory.getQueue('analytics');
      const addSpy = jest.spyOn(mockQueue, 'add');

      const result = await jobService.enqueueAnalyticsJob(userId);

      expect(JobExecutionModel.create).toHaveBeenCalledWith({
        userId,
        queueName: 'analytics',
        jobId: expect.any(String),
        status: 'PENDING',
      });
      expect(addSpy).toHaveBeenCalledWith(
        'calculate',
        { userId },
        { jobId: expect.any(String), priority: JOB_PRIORITIES.MEDIUM }
      );
      expect(result).toBe(mockTraceDoc);
    });
  });

  describe('enqueueReportJob()', () => {
    it('should queue PDF/HTML report task with low priority', async () => {
      const sessionId = 'session_777';
      const mockTraceDoc = { jobId: mockJobId, status: 'PENDING' };

      (JobExecutionModel.create as jest.Mock).mockResolvedValue(mockTraceDoc);
      const mockQueue = QueueFactory.getQueue('report');
      const addSpy = jest.spyOn(mockQueue, 'add');

      const result = await jobService.enqueueReportJob(userId, sessionId, 'html');

      expect(JobExecutionModel.create).toHaveBeenCalledWith({
        userId,
        queueName: 'report',
        jobId: expect.any(String),
        status: 'PENDING',
      });
      expect(addSpy).toHaveBeenCalledWith(
        'generate',
        { userId, sessionId, type: 'html' },
        { jobId: expect.any(String), priority: JOB_PRIORITIES.LOW }
      );
      expect(result).toBe(mockTraceDoc);
    });
  });

  describe('enqueueEmailJob()', () => {
    it('should queue email task with low priority', async () => {
      const email = 'candidate@gmail.com';
      const mockTraceDoc = { jobId: mockJobId, status: 'PENDING' };

      (JobExecutionModel.create as jest.Mock).mockResolvedValue(mockTraceDoc);
      const mockQueue = QueueFactory.getQueue('email');
      const addSpy = jest.spyOn(mockQueue, 'add');

      const result = await jobService.enqueueEmailJob(userId, email, 'Welcome!', 'Hello');

      expect(JobExecutionModel.create).toHaveBeenCalledWith({
        userId,
        queueName: 'email',
        jobId: expect.any(String),
        status: 'PENDING',
      });
      expect(addSpy).toHaveBeenCalledWith(
        'send',
        { userId, email, subject: 'Welcome!', body: 'Hello' },
        { jobId: expect.any(String), priority: JOB_PRIORITIES.LOW }
      );
      expect(result).toBe(mockTraceDoc);
    });
  });

  describe('getJobExecution()', () => {
    it('should fetch the database trace from mongoose model', async () => {
      const mockTrace = { jobId: mockJobId };
      (JobExecutionModel.findOne as jest.Mock).mockResolvedValue(mockTrace);

      const result = await jobService.getJobExecution(mockJobId);

      expect(JobExecutionModel.findOne).toHaveBeenCalledWith({ jobId: mockJobId });
      expect(result).toBe(mockTrace);
    });
  });

  describe('getJobStatusFromQueue()', () => {
    it('should fetch internal job details from the BullMQ queue', async () => {
      const mockJob = {
        getState: jest.fn().mockResolvedValue('active'),
        progress: 50,
        failedReason: null,
        attemptsMade: 1,
        timestamp: 1234567,
        processedOn: 1234568,
        finishedOn: null,
      };

      const mockQueue = QueueFactory.getQueue('resume');
      const getJobSpy = jest.spyOn(mockQueue, 'getJob').mockResolvedValue(mockJob as any);

      const result = await jobService.getJobStatusFromQueue('resume', mockJobId);

      expect(getJobSpy).toHaveBeenCalledWith(mockJobId);
      expect(result).toEqual({
        jobId: mockJobId,
        queueName: 'resume',
        state: 'active',
        progress: 50,
        failedReason: null,
        attemptsMade: 1,
        timestamp: 1234567,
        processedOn: 1234568,
        finishedOn: null,
      });
    });

    it('should return null if the job does not exist in queue memory', async () => {
      const mockQueue = QueueFactory.getQueue('resume');
      jest.spyOn(mockQueue, 'getJob').mockResolvedValue(undefined as any);

      const result = await jobService.getJobStatusFromQueue('resume', mockJobId);

      expect(result).toBeNull();
    });
  });
});
