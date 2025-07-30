const request = require('supertest');
const app = require('../server');
const { User, Project } = require('../models');
const path = require('path');
const fs = require('fs');

describe('Projects and File Upload Tests', () => {
  let userToken, adminToken, userId;

  const testUser = {
    firstName: 'Test',
    lastName: 'User',
    email: 'test@example.com',
    password: 'TestPass123',
    role: 'researcher'
  };

  const adminUser = {
    firstName: 'Admin',
    lastName: 'User',
    email: 'admin@example.com',
    password: 'AdminPass123',
    role: 'admin'
  };

  const testProject = {
    title: 'Test Project',
    projectCode: 'PROJ001',
    principalInvestigator: 'Dr. Test',
    startDate: '2023-12-01',
    status: 'planning',
    priority: 'medium'
  };

  beforeAll(async () => {
    // Create test users and get tokens
    const userResponse = await request(app)
      .post('/api/auth/register')
      .send(testUser);
    userToken = userResponse.body.token;
    userId = userResponse.body.user.id;

    const adminResponse = await request(app)
      .post('/api/auth/register')
      .send(adminUser);
    adminToken = adminResponse.body.token;

    // Create test files for upload testing
    const testDir = path.join(__dirname, 'fixtures');
    if (!fs.existsSync(testDir)) {
      fs.mkdirSync(testDir, { recursive: true });
    }

    // Create a test PDF file
    const pdfContent = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]>>endobj\nxref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \ntrailer<</Size 4/Root 1 0 R>>\nstartxref\n174\n%%EOF');
    fs.writeFileSync(path.join(testDir, 'test.pdf'), pdfContent);

    // Create a test text file (invalid mime type)
    fs.writeFileSync(path.join(testDir, 'test.txt'), 'This is a test file');

    // Create a test CSV file
    fs.writeFileSync(path.join(testDir, 'test.csv'), 'header1,header2\nvalue1,value2');
  });

  beforeEach(async () => {
    // Clean up projects before each test
    await Project.destroy({ where: {} });
  });

  describe('POST /api/projects', () => {
    test('should create a new project with valid data', async () => {
      const response = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${userToken}`)
        .send(testProject)
        .expect(201);

      expect(response.body).toHaveProperty('message', 'Project created successfully');
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('title', testProject.title);
      expect(response.body.data).toHaveProperty('projectCode', testProject.projectCode);
      expect(response.body.data).toHaveProperty('createdBy', userId);
    });

    test('should not create project with duplicate project code', async () => {
      // Create first project
      await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${userToken}`)
        .send(testProject)
        .expect(201);

      // Try to create another project with same code
      const response = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${userToken}`)
        .send(testProject)
        .expect(500); // Should fail due to unique constraint

      expect(response.body).toHaveProperty('message');
    });
  });

  describe('File Upload Tests', () => {
    let projectId;

    beforeEach(async () => {
      // Create a test project for file uploads
      const project = await Project.create({ ...testProject, createdBy: userId });
      projectId = project.id;
    });

    test('should upload valid PDF file', async () => {
      const testFile = path.join(__dirname, 'fixtures', 'test.pdf');

      const response = await request(app)
        .post(`/api/projects/${projectId}/upload`)
        .set('Authorization', `Bearer ${userToken}`)
        .attach('documents', testFile)
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Documents uploaded successfully');
      expect(response.body).toHaveProperty('documents');
      expect(response.body.documents).toHaveLength(1);
      expect(response.body.documents[0]).toHaveProperty('originalName', 'test.pdf');
      expect(response.body.documents[0]).toHaveProperty('mimetype', 'application/pdf');
    });

    test('should upload valid CSV file', async () => {
      const testFile = path.join(__dirname, 'fixtures', 'test.csv');

      const response = await request(app)
        .post(`/api/projects/${projectId}/upload`)
        .set('Authorization', `Bearer ${userToken}`)
        .attach('documents', testFile)
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Documents uploaded successfully');
      expect(response.body.documents[0]).toHaveProperty('originalName', 'test.csv');
      expect(response.body.documents[0]).toHaveProperty('mimetype', 'text/csv');
    });

    test('should reject invalid file type', async () => {
      const testFile = path.join(__dirname, 'fixtures', 'test.txt');

      const response = await request(app)
        .post(`/api/projects/${projectId}/upload`)
        .set('Authorization', `Bearer ${userToken}`)
        .attach('documents', testFile)
        .expect(500);

      expect(response.body).toHaveProperty('message', 'Server error uploading documents');
    });

    test('should not allow unauthorized file upload', async () => {
      const testFile = path.join(__dirname, 'fixtures', 'test.pdf');

      const response = await request(app)
        .post(`/api/projects/${projectId}/upload`)
        .attach('documents', testFile)
        .expect(401);

      expect(response.body).toHaveProperty('message', 'Access token required');
    });

    test('should not upload to non-existent project', async () => {
      const testFile = path.join(__dirname, 'fixtures', 'test.pdf');

      const response = await request(app)
        .post('/api/projects/99999/upload')
        .set('Authorization', `Bearer ${userToken}`)
        .attach('documents', testFile)
        .expect(404);

      expect(response.body).toHaveProperty('message', 'Project not found');
    });
  });

  describe('GET /api/projects', () => {
    beforeEach(async () => {
      // Create test projects
      await Project.create({ ...testProject, createdBy: userId });
      await Project.create({
        ...testProject,
        title: 'Another Project',
        projectCode: 'PROJ002',
        status: 'active',
        createdBy: userId
      });
    });

    test('should get all projects with authentication', async () => {
      const response = await request(app)
        .get('/api/projects')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Projects retrieved successfully');
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveLength(2);
      expect(response.body).toHaveProperty('pagination');
    });

    test('should filter projects by status', async () => {
      const response = await request(app)
        .get('/api/projects?status=active')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.body.data).toHaveLength(1);
      expect(response.body.data[0]).toHaveProperty('status', 'active');
    });
  });

  describe('PUT /api/projects/:id', () => {
    let projectId;

    beforeEach(async () => {
      const project = await Project.create({ ...testProject, createdBy: userId });
      projectId = project.id;
    });

    test('should update project by creator', async () => {
      const updateData = {
        status: 'active',
        description: 'Updated project description'
      };

      const response = await request(app)
        .put(`/api/projects/${projectId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Project updated successfully');
      expect(response.body.data).toHaveProperty('status', updateData.status);
      expect(response.body.data).toHaveProperty('description', updateData.description);
    });
  });

  describe('DELETE /api/projects/:id', () => {
    let projectId;

    beforeEach(async () => {
      const project = await Project.create({ ...testProject, createdBy: userId });
      projectId = project.id;
    });

    test('should delete project by admin', async () => {
      const response = await request(app)
        .delete(`/api/projects/${projectId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('message', 'Project deleted successfully');

      // Verify project is deleted
      const getResponse = await request(app)
        .get(`/api/projects/${projectId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(404);
    });
  });

  afterAll(async () => {
    // Clean up test files
    const testDir = path.join(__dirname, 'fixtures');
    if (fs.existsSync(testDir)) {
      fs.rmSync(testDir, { recursive: true, force: true });
    }
  });
});
