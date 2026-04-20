/**
 * Suite inicial de tests unitarios (LTI — inserción de candidatos).
 * Convención del repo: todos los tests del backend viven en este único fichero.
 * User stories: prompts/testing-user-stories.md (US-01 … US-11).
 */

// --- US-01: ruta HTTP (mock del flujo addCandidate)
jest.mock('../presentation/controllers/candidateController', () => ({
  addCandidate: jest.fn(),
}));

import request from 'supertest';
import express from 'express';
import candidateRoutes from '../routes/candidateRoutes';
import { addCandidate } from '../presentation/controllers/candidateController';
import { validateCandidateData } from '../application/validator';
import { addCandidate as addCandidateService } from '../application/services/candidateService';
import { Candidate } from '../domain/models/Candidate';
import { Education } from '../domain/models/Education';
import { WorkExperience } from '../domain/models/WorkExperience';
import { Resume } from '../domain/models/Resume';

const mockedAddCandidate = addCandidate as jest.MockedFunction<typeof addCandidate>;

// =============================================================================
// US-01 — POST JSON /candidates
// =============================================================================

describe('POST /candidates (US-01)', () => {
  const buildApp = () => {
    const app = express();
    app.use(express.json());
    app.use('/candidates', candidateRoutes);
    return app;
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns 201 and the record returned by the add flow when persistence succeeds', async () => {
    const created = { id: 1, firstName: 'Ana', lastName: 'López', email: 'ana@example.com' };
    mockedAddCandidate.mockResolvedValue(created as never);

    const res = await request(buildApp())
      .post('/candidates')
      .send({ firstName: 'Ana', lastName: 'López', email: 'ana@example.com' })
      .set('Content-Type', 'application/json');

    expect(res.status).toBe(201);
    expect(res.body).toEqual(created);
  });

  it('returns 400 with message text when the add flow throws a standard Error', async () => {
    mockedAddCandidate.mockRejectedValue(new Error('Invalid email'));

    const res = await request(buildApp())
      .post('/candidates')
      .send({})
      .set('Content-Type', 'application/json');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: 'Invalid email' });
  });

  it('returns 500 when the add flow throws a non-Error value', async () => {
    mockedAddCandidate.mockRejectedValue('boom');

    const res = await request(buildApp())
      .post('/candidates')
      .send({})
      .set('Content-Type', 'application/json');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ message: 'An unexpected error occurred' });
  });
});

// =============================================================================
// US-02 — US-05 validateCandidateData
// =============================================================================

const validCore = () => ({
  firstName: 'María',
  lastName: 'Fernández',
  email: 'maria@example.com',
});

describe('validateCandidateData — personal fields (US-02)', () => {
  it('rejects invalid name (too short)', () => {
    expect(() => validateCandidateData({ ...validCore(), firstName: 'M' })).toThrow('Invalid name');
  });

  it('rejects invalid name (forbidden characters)', () => {
    expect(() => validateCandidateData({ ...validCore(), lastName: 'Doe3' })).toThrow('Invalid name');
  });

  it('rejects invalid email', () => {
    expect(() => validateCandidateData({ ...validCore(), email: 'not-an-email' })).toThrow(
      'Invalid email',
    );
  });

  it('rejects invalid phone when provided', () => {
    expect(() => validateCandidateData({ ...validCore(), phone: '123456789' })).toThrow('Invalid phone');
  });

  it('rejects address longer than allowed', () => {
    const long = 'x'.repeat(101);
    expect(() => validateCandidateData({ ...validCore(), address: long })).toThrow('Invalid address');
  });
});

describe('validateCandidateData — education (US-03)', () => {
  it('rejects invalid institution', () => {
    expect(() =>
      validateCandidateData({
        ...validCore(),
        educations: [{ institution: '', title: 'BSc', startDate: '2020-01-01' }],
      }),
    ).toThrow('Invalid institution');
  });

  it('rejects invalid title', () => {
    expect(() =>
      validateCandidateData({
        ...validCore(),
        educations: [{ institution: 'Uni', title: '', startDate: '2020-01-01' }],
      }),
    ).toThrow('Invalid title');
  });

  it('rejects invalid education dates', () => {
    expect(() =>
      validateCandidateData({
        ...validCore(),
        educations: [{ institution: 'Uni', title: 'BSc', startDate: 'bad' }],
      }),
    ).toThrow('Invalid date');

    expect(() =>
      validateCandidateData({
        ...validCore(),
        educations: [
          { institution: 'Uni', title: 'BSc', startDate: '2020-01-01', endDate: 'bad' },
        ],
      }),
    ).toThrow('Invalid end date');
  });
});

describe('validateCandidateData — work experience (US-04)', () => {
  const baseExp = {
    company: 'Acme',
    position: 'Dev',
    startDate: '2020-01-01',
  };

  it('rejects invalid company', () => {
    expect(() =>
      validateCandidateData({
        ...validCore(),
        workExperiences: [{ ...baseExp, company: '' }],
      }),
    ).toThrow('Invalid company');
  });

  it('rejects invalid position', () => {
    expect(() =>
      validateCandidateData({
        ...validCore(),
        workExperiences: [{ ...baseExp, position: '' }],
      }),
    ).toThrow('Invalid position');
  });

  it('rejects description that is too long', () => {
    expect(() =>
      validateCandidateData({
        ...validCore(),
        workExperiences: [{ ...baseExp, description: 'x'.repeat(201) }],
      }),
    ).toThrow('Invalid description');
  });

  it('rejects invalid work dates', () => {
    expect(() =>
      validateCandidateData({
        ...validCore(),
        workExperiences: [{ ...baseExp, startDate: 'nope' }],
      }),
    ).toThrow('Invalid date');

    expect(() =>
      validateCandidateData({
        ...validCore(),
        workExperiences: [{ ...baseExp, endDate: 'nope' }],
      }),
    ).toThrow('Invalid end date');
  });
});

describe('validateCandidateData — CV metadata (US-05)', () => {
  it('rejects non-object cv payload', () => {
    expect(() =>
      validateCandidateData({ ...validCore(), cv: 'not-an-object' as unknown as object }),
    ).toThrow('Invalid CV data');
  });

  it('rejects cv missing file metadata', () => {
    expect(() =>
      validateCandidateData({ ...validCore(), cv: { filePath: '/a' } as any }),
    ).toThrow('Invalid CV data');
  });
});

// =============================================================================
// US-06 — US-11 addCandidate (servicio; prototipos mockeados)
// =============================================================================

const minimalValidPayload = () => ({
  firstName: 'Laura',
  lastName: 'Martínez',
  email: 'laura@example.com',
});

describe('addCandidate — core persistence (US-06)', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest.spyOn(Education.prototype, 'save').mockResolvedValue(undefined as never);
    jest.spyOn(WorkExperience.prototype, 'save').mockResolvedValue(undefined as never);
    jest.spyOn(Resume.prototype, 'save').mockResolvedValue(undefined as never);
  });

  it('creates a candidate row and returns it with a generated id', async () => {
    const saved = { id: 42, ...minimalValidPayload() };
    jest.spyOn(Candidate.prototype, 'save').mockResolvedValue(saved as never);

    const result = await addCandidateService(minimalValidPayload());

    expect(result).toEqual(saved);
    expect(Candidate.prototype.save).toHaveBeenCalledTimes(1);
  });
});

describe('addCandidate — nested schooling (US-07)', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest
      .spyOn(Candidate.prototype, 'save')
      .mockResolvedValue({ id: 7, ...minimalValidPayload() } as never);
    jest.spyOn(Education.prototype, 'save').mockResolvedValue(undefined as never);
    jest.spyOn(WorkExperience.prototype, 'save').mockResolvedValue(undefined as never);
    jest.spyOn(Resume.prototype, 'save').mockResolvedValue(undefined as never);
  });

  it('persists one education row per supplied entry after the parent exists', async () => {
    const payload = {
      ...minimalValidPayload(),
      educations: [
        { institution: 'Uni A', title: 'BSc', startDate: '2018-09-01' },
        { institution: 'Uni B', title: 'MSc', startDate: '2020-09-01' },
      ],
    };

    await addCandidateService(payload);

    expect(Education.prototype.save).toHaveBeenCalledTimes(2);
  });
});

describe('addCandidate — nested employment (US-08)', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest
      .spyOn(Candidate.prototype, 'save')
      .mockResolvedValue({ id: 8, ...minimalValidPayload() } as never);
    jest.spyOn(Education.prototype, 'save').mockResolvedValue(undefined as never);
    jest.spyOn(WorkExperience.prototype, 'save').mockResolvedValue(undefined as never);
    jest.spyOn(Resume.prototype, 'save').mockResolvedValue(undefined as never);
  });

  it('persists one employment row per supplied entry after the parent exists', async () => {
    const payload = {
      ...minimalValidPayload(),
      workExperiences: [
        { company: 'Acme', position: 'Dev', startDate: '2019-01-01' },
        { company: 'Globex', position: 'Lead', startDate: '2021-03-01' },
      ],
    };

    await addCandidateService(payload);

    expect(WorkExperience.prototype.save).toHaveBeenCalledTimes(2);
  });
});

describe('addCandidate — resume metadata (US-09)', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest
      .spyOn(Candidate.prototype, 'save')
      .mockResolvedValue({ id: 9, ...minimalValidPayload() } as never);
    jest.spyOn(Education.prototype, 'save').mockResolvedValue(undefined as never);
    jest.spyOn(WorkExperience.prototype, 'save').mockResolvedValue(undefined as never);
    jest.spyOn(Resume.prototype, 'save').mockResolvedValue(undefined as never);
  });

  it('persists resume metadata when a non-empty cv object is supplied', async () => {
    const payload = {
      ...minimalValidPayload(),
      cv: { filePath: '/files/cv.pdf', fileType: 'application/pdf' },
    };

    await addCandidateService(payload);

    expect(Resume.prototype.save).toHaveBeenCalledTimes(1);
  });
});

describe('addCandidate — duplicate email (US-10)', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest.spyOn(Education.prototype, 'save').mockResolvedValue(undefined as never);
    jest.spyOn(WorkExperience.prototype, 'save').mockResolvedValue(undefined as never);
    jest.spyOn(Resume.prototype, 'save').mockResolvedValue(undefined as never);
  });

  it('maps Prisma P2002 to a user-facing duplicate email message', async () => {
    const dup = new Error('Unique constraint failed');
    (dup as any).code = 'P2002';
    jest.spyOn(Candidate.prototype, 'save').mockRejectedValue(dup);

    await expect(addCandidateService(minimalValidPayload())).rejects.toThrow(
      'The email already exists in the database',
    );
  });
});

describe('addCandidate — database unreachable signal (US-11)', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest.spyOn(Education.prototype, 'save').mockResolvedValue(undefined as never);
    jest.spyOn(WorkExperience.prototype, 'save').mockResolvedValue(undefined as never);
    jest.spyOn(Resume.prototype, 'save').mockResolvedValue(undefined as never);
  });

  it('surfaces the domain message when persistence cannot reach the database', async () => {
    jest.spyOn(Candidate.prototype, 'save').mockRejectedValue(
      new Error(
        'No se pudo conectar con la base de datos. Por favor, asegúrese de que el servidor de base de datos esté en ejecución.',
      ),
    );

    await expect(addCandidateService(minimalValidPayload())).rejects.toThrow(/base de datos/i);
  });
});
