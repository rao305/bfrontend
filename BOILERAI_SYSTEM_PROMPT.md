# BoilerAI - Comprehensive System Prompt & Technical Documentation

## System Overview

BoilerAI is a sophisticated, production-ready academic planning and advising system specifically designed for Purdue University Computer Science, Data Science, and Artificial Intelligence undergraduate students. The system combines structured knowledge base management, intelligent AI-powered advising, comprehensive academic planning, and modern web technologies to deliver personalized academic guidance.

## Core Architecture

### Technology Stack
- **Frontend**: React 18 + TypeScript, Vite, Tailwind CSS, Framer Motion
- **Backend**: FastAPI (Python), Node.js microservices
- **Database**: PostgreSQL with Supabase integration
- **Authentication**: Microsoft Entra ID (Azure AD) with Purdue tenant validation
- **AI Integration**: OpenAI GPT-4, Google Gemini, with intelligent provider selection
- **Deployment**: Docker containerization, production-ready configuration

### System Components

#### 1. Authentication & User Management
- **Microsoft Entra ID Integration**: Secure SSO with Purdue University tenant
- **Multi-tenant Architecture**: Row-level security (RLS) for data isolation
- **User Onboarding Flow**: New vs. existing user detection and routing
- **Session Management**: JWT-based authentication with 7-day sessions
- **Privacy-First Design**: FERPA-compliant data handling, no persistent PII storage

#### 2. Knowledge Base System
- **Structured Data Model**: 25+ CS courses with complete prerequisite chains
- **Track Support**: Machine Intelligence and Software Engineering tracks
- **Prerequisite Validation**: Complex AND/OR logic with grade requirements
- **Degree Requirements**: Complete CS, Data Science, and AI major requirements
- **Course Catalog**: 43+ courses with descriptions, credits, and learning outcomes

#### 3. AI-Powered Academic Advisor
- **Multi-Provider Support**: OpenAI GPT-4 and Google Gemini integration
- **Intelligent Query Classification**: Intent recognition and context analysis
- **Conversation Flow Management**: Multi-turn dialogue with context preservation
- **Academic Domain Expertise**: Specialized knowledge of Purdue CS programs
- **Anti-Looping Protocols**: Prevents repetitive questioning and maintains efficiency

#### 4. Academic Planning Engine
- **Deterministic Scheduling**: Algorithm-based course planning with constraint satisfaction
- **Prerequisite Enforcement**: Automatic validation of course dependencies
- **Track Declaration Logic**: Enforces CS 25200 deadline for track selection
- **What-If Analysis**: Course addition/removal scenario planning
- **Graduation Timeline Optimization**: Multi-semester planning with risk assessment

#### 5. Transcript Processing System
- **OCR Integration**: Text-based transcript parsing with VLM support
- **Manual Input Support**: JSON form validation for transcript data
- **Profile Generation**: Normalized student academic profiles
- **FERPA Compliance**: Ephemeral processing without persistent storage

## Detailed Feature Specifications

### Frontend Features

#### User Interface Components
- **Purdue-Branded Design**: Black and gold theme with modern UI/UX
- **Responsive Layout**: Mobile-first design optimized for all devices
- **Dark/Light Theme Support**: System preference detection and manual toggle
- **Component Library**: Custom PurdueUI components with consistent styling
- **Animation System**: Framer Motion for smooth transitions and micro-interactions

#### Core Pages
1. **Dashboard**: Academic overview with progress tracking and quick actions
2. **AI Assistant**: Conversational interface for academic guidance
3. **Course Explorer**: Searchable course catalog with filtering and details
4. **Academic Planner**: Interactive semester planning with drag-and-drop
5. **Degree Audit**: Comprehensive requirement tracking and progress visualization
6. **Transcript Upload**: Secure file processing with OCR capabilities
7. **Settings**: User preferences, API key management, and account settings

#### Navigation & UX
- **Sidebar Navigation**: Persistent navigation with active state indicators
- **Breadcrumb System**: Context-aware navigation for deep pages
- **Search Functionality**: Global search across courses, requirements, and content
- **Notification System**: Toast notifications and alert management
- **Loading States**: Skeleton screens and progress indicators

### Backend Features

#### API Gateway (FastAPI)
- **RESTful Endpoints**: Comprehensive API for all frontend operations
- **Server-Sent Events**: Real-time updates for planning progress
- **CORS Configuration**: Secure cross-origin resource sharing
- **Input Validation**: Pydantic models for type safety and validation
- **Error Handling**: Comprehensive error responses with proper HTTP status codes

#### Core Services
1. **Academic Planning Service**: Course scheduling and prerequisite validation
2. **Knowledge Base Service**: Structured data access and query processing
3. **AI Integration Service**: Multi-provider LLM orchestration
4. **Transcript Processing Service**: OCR and data extraction
5. **User Management Service**: Authentication and profile management

#### Database Schema
- **Users Table**: Authentication, preferences, and session data
- **Courses Table**: Course catalog with prerequisites and metadata
- **Academic Plans Table**: User-specific planning data
- **Transcripts Table**: Ephemeral transcript processing data
- **Requirements Table**: Degree requirement definitions
- **Tracks Table**: Major track and concentration data

### AI & Intelligence Features

#### Query Processing Pipeline
1. **Intent Classification**: Determines user intent (course info, planning, general advice)
2. **Context Analysis**: Extracts relevant academic context and constraints
3. **Knowledge Retrieval**: Accesses structured knowledge base for accurate information
4. **Response Generation**: Creates personalized, actionable academic guidance
5. **Conversation Management**: Maintains context across multi-turn interactions

#### Academic Expertise
- **Course Prerequisites**: Complete understanding of CS course dependencies
- **Track Requirements**: Machine Intelligence vs. Software Engineering track knowledge
- **Degree Planning**: 120-credit degree optimization with constraint satisfaction
- **CODO Requirements**: Change of Degree Objective evaluation and guidance
- **Purdue Policies**: University-specific academic policies and procedures

#### Intelligent Features
- **Proactive Recommendations**: Suggests courses based on academic progress
- **Risk Assessment**: Identifies potential academic challenges and solutions
- **Alternative Planning**: Generates backup plans for course conflicts
- **Progress Tracking**: Monitors degree completion and requirement fulfillment
- **Personalization**: Adapts advice based on user's academic history and goals

### Data Management

#### Knowledge Base Structure
```json
{
  "courses": {
    "CS18000": {
      "title": "Problem Solving and Object-Oriented Programming",
      "credits": 4,
      "prerequisites": [],
      "level": "foundational",
      "description": "Introduction to programming concepts..."
    }
  },
  "tracks": {
    "machine_intelligence": {
      "name": "Machine Intelligence Track",
      "requirements": ["CS37300", "CS38100", "CS47100", "STAT41600"],
      "electives": ["CS31100", "CS41100", "CS31400", "CS34800"]
    }
  },
  "requirements": {
    "cs_core": {
      "courses": ["CS18000", "CS18200", "CS24000", "CS25000", "CS25100", "CS25200"],
      "min_grade": "C"
    }
  }
}
```

#### Database Relationships
- **One-to-Many**: Users → Academic Plans → Planned Courses
- **Many-to-Many**: Courses ↔ Prerequisites (self-referential)
- **Hierarchical**: Tracks → Track Groups → Course Lists
- **Temporal**: Academic Plans → Semester Schedules → Course Offerings

### Security & Compliance

#### Authentication Security
- **OAuth 2.0 + PKCE**: Secure Microsoft Entra ID integration
- **JWT Tokens**: Stateless authentication with configurable expiration
- **Purdue Domain Validation**: Restricts access to @purdue.edu accounts
- **Session Management**: Secure session handling with automatic cleanup

#### Data Protection
- **FERPA Compliance**: Educational records processed ephemerally
- **Row-Level Security**: Multi-tenant data isolation
- **Encryption**: Data encryption at rest and in transit
- **Audit Logging**: Comprehensive activity tracking for security monitoring

#### Privacy Features
- **No PII Storage**: Raw prompts and responses not persisted
- **Data Minimization**: Only necessary academic data retained
- **User Control**: Granular privacy settings and data deletion
- **Transparency**: Clear data usage policies and user consent

### Performance & Scalability

#### Optimization Features
- **Database Indexing**: Optimized queries with proper indexing strategy
- **Caching Layer**: Redis-based caching for frequently accessed data
- **API Rate Limiting**: Prevents abuse and ensures fair usage
- **Connection Pooling**: Efficient database connection management

#### Monitoring & Observability
- **Health Checks**: Automated system health monitoring
- **Performance Metrics**: Response time and throughput tracking
- **Error Tracking**: Comprehensive error logging and alerting
- **Usage Analytics**: User behavior and system utilization metrics

### Integration Capabilities

#### External Services
- **Microsoft Graph API**: User profile and organizational data
- **Purdue Course Catalog**: Real-time course information updates
- **OCR Services**: Document processing and text extraction
- **Email Services**: Notification and communication features

#### API Endpoints
- **REST API**: Full CRUD operations for all data entities
- **GraphQL**: Flexible querying for complex data relationships
- **WebSocket**: Real-time communication for live updates
- **Webhook Support**: Event-driven integrations with external systems

## Technical Implementation Details

### Frontend Architecture
- **Component-Based Design**: Reusable UI components with TypeScript
- **State Management**: React Context API with custom hooks
- **Routing**: React Router with protected routes and lazy loading
- **Styling**: Tailwind CSS with custom design system
- **Build System**: Vite for fast development and optimized production builds

### Backend Architecture
- **Microservices**: Modular service architecture with clear boundaries
- **API Gateway**: Centralized request routing and authentication
- **Database Layer**: SQLAlchemy ORM with PostgreSQL
- **Caching**: Redis for session storage and frequently accessed data
- **Queue System**: Background job processing for heavy operations

### AI Integration
- **Provider Abstraction**: Unified interface for multiple LLM providers
- **Prompt Engineering**: Specialized prompts for academic advising
- **Context Management**: Intelligent context preservation across conversations
- **Response Optimization**: Structured responses with academic accuracy
- **Fallback Handling**: Graceful degradation when AI services are unavailable

### Deployment & DevOps
- **Containerization**: Docker containers for consistent deployment
- **Environment Management**: Separate configurations for development, staging, and production
- **Database Migrations**: Version-controlled schema changes
- **Health Monitoring**: Automated health checks and alerting
- **Backup Strategy**: Regular database backups and disaster recovery

## Business Value & Impact

### Student Benefits
- **Personalized Guidance**: AI-powered academic advising tailored to individual needs
- **Efficient Planning**: Automated course scheduling with prerequisite validation
- **Progress Tracking**: Real-time degree completion monitoring
- **Risk Mitigation**: Early identification of academic challenges
- **Time Savings**: Streamlined academic planning and course selection

### Administrative Benefits
- **Reduced Workload**: Automated academic advising reduces advisor workload
- **Consistent Guidance**: Standardized academic advice across all students
- **Data Insights**: Analytics on student academic patterns and challenges
- **Compliance**: FERPA-compliant data handling and privacy protection
- **Scalability**: System can handle growing student population

### Technical Benefits
- **Modern Architecture**: Built with current best practices and technologies
- **Maintainability**: Clean, well-documented codebase with comprehensive testing
- **Extensibility**: Modular design allows for easy feature additions
- **Performance**: Optimized for speed and scalability
- **Reliability**: Robust error handling and recovery mechanisms

## Future Roadmap

### Planned Enhancements
- **Mobile App**: Native iOS and Android applications
- **Advanced Analytics**: Machine learning for predictive academic insights
- **Integration Expansion**: Additional university systems and services
- **AI Improvements**: Enhanced natural language understanding and response generation
- **Collaboration Features**: Multi-user planning and advisor-student collaboration

### Scalability Considerations
- **Multi-University Support**: Architecture designed for expansion to other institutions
- **Internationalization**: Multi-language support for diverse student populations
- **Advanced AI**: Integration with cutting-edge AI models and capabilities
- **Real-time Collaboration**: Live collaborative planning features
- **Advanced Reporting**: Comprehensive analytics and reporting dashboard

This system represents a comprehensive, production-ready academic planning and advising platform that combines modern web technologies, artificial intelligence, and deep domain expertise to deliver exceptional value to Purdue University students and administrators.
