const swaggerJsdoc = require("swagger-jsdoc");

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Version Control System API",
      version: "1.0.0",
      description: "CodeVault collaborative version control system API",
      contact: {
        name: "Developer",
        email: "developer@example.com",
      },
    },
    servers: [
      {
        url: process.env.API_PUBLIC_URL || `http://localhost:${process.env.PORT || 3000}`,
        description: "API Server",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
      schemas: {
        User: {
          type: "object",
          properties: {
            _id: { type: "string" },
            username: { type: "string" },
            repositories: { type: "array", items: { type: "string" } },
            followedUsers: { type: "array", items: { type: "string" } },
            followers: { type: "array", items: { type: "string" } },
            starRepos: { type: "array", items: { type: "string" } },
          },
        },
        RepositoryInput: {
          type: "object",
          required: ["name"],
          properties: {
            name: { type: "string" },
            description: { type: "string" },
            visibility: { type: "boolean" },
            content: { type: "array", items: { type: "string" } },
          },
        },
        IssueInput: {
          type: "object",
          required: ["title", "description"],
          properties: {
            title: { type: "string" },
            description: { type: "string" },
            status: { type: "string", enum: ["open", "closed"] },
          },
        },
      },
    },
    security: [{
      bearerAuth: [],
    }],
  },
  apis: ["./src/routes/*.js"],
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = { swaggerSpec };
