# JARVIS Mobile Assistant

JARVIS is a mobile AI assistant built with React Native, Expo and TypeScript.

The application combines an AI chat with voice input, text-to-speech, notes, reminders and conversation history. The backend communicates with Google Gemini, while Firebase Realtime Database is used for persistent data.

This project was created as a mobile programming final project.

## Features

### AI Chat

Users can send messages to JARVIS and receive AI-generated responses.

The mobile application sends the message to an Express backend, which communicates with Google Gemini.

JARVIS also receives recent conversation history, allowing it to understand follow-up messages.

Example:

```text
User:
Remind me to submit my assignment.

JARVIS:
When would you like to be reminded?

User:
Tomorrow at 15:00.

JARVIS:
Reminder created for tomorrow at 15:00.
```

### Speech-to-Text

Users can record speech using the microphone.

The audio recording is sent to the backend and Gemini converts the audio into text. The transcription is then placed into the message input field.

Flow:

```text
Microphone
→ Expo Audio
→ Backend
→ Gemini transcription
→ Text input
```

### Text-to-Speech

JARVIS can read AI responses aloud using Expo Speech.

Finnish speech is used by default.

### Notes

Users can create notes manually from the Notes screen.

JARVIS can also create notes with AI tool calling.

Example:

```text
Save a note: buy milk
```

JARVIS recognizes the request and saves the note to Firebase.

Notes are stored in Firebase Realtime Database and remain available after restarting the application.

Notes can also be deleted by swiping them to the left.

### Reminders

Users can create reminders manually by selecting:

- reminder text
- date
- time

The application uses local notifications to show the reminder at the selected time.

JARVIS can also create reminders using natural language.

Examples:

```text
Remind me in 20 minutes to drink water.
```

or:

```text
Remind me tomorrow at 15:00 to submit my assignment.
```

If the user does not provide a time, JARVIS can ask a follow-up question.

```text
User:
Remind me to submit my assignment.

JARVIS:
When would you like to be reminded?

User:
In 30 minutes.
```

Upcoming reminders are displayed on the Reminders screen.

A reminder can be cancelled by swiping it to the left.

### Conversation History

Each conversation is stored separately in Firebase.

Users can:

- start a new conversation
- view previous conversations
- reopen an old conversation
- delete conversations with a swipe gesture

The AI receives the latest messages from the active conversation so it can understand context.

## Technologies

### Mobile

- React Native
- Expo
- TypeScript
- React Navigation
- Expo Audio
- Expo Speech
- Expo Notifications
- Expo File System
- React Native Gesture Handler
- React Native Reanimated
- DateTimePicker

### Backend

- Node.js
- Express
- TypeScript
- Google Gemini API
- Multer
- CORS

### Database

- Firebase Realtime Database

Firebase stores:

```text
conversations/
notes/
```

Each conversation contains its own messages.

Example:

```text
conversations/
    conversation-id/
        messages/
            message-id/
                role
                content
                createdAt
```

## Architecture

The application is divided into a mobile frontend and a backend API.

```text
React Native mobile application
        |
        | HTTP
        v
Express / TypeScript backend
        |
        | Gemini API
        v
Google Gemini
```

Firebase is accessed by the mobile application for persistent data.

```text
Mobile application
        |
        v
Firebase Realtime Database
```

Local reminders are handled on the mobile device using Expo Notifications.

## AI Tool Calling

JARVIS supports AI tool calling.

Instead of only generating text, Gemini can decide that the application should perform an action.

Currently implemented tools:

```text
create_note
create_reminder
```

Example:

```text
User:
Save a note: buy coffee
```

Gemini returns a `create_note` tool call.

The mobile application then saves the note to Firebase.

For reminders:

```text
User:
Remind me tomorrow at 18:00 to go to the gym.
```

Gemini returns information similar to:

```text
tool: create_reminder
content: go to the gym
scheduledAt: 2026-12-06T18:00:00
```

The mobile application then schedules the local notification.

## Project Structure

```text
lopputyo/
│
├── App.tsx
├── README.md
├── package.json
│
├── src/
│   ├── context/
│   │   └── ChatContext.tsx
│   │
│   ├── screens/
│   │   ├── AssistantScreen.tsx
│   │   ├── HistoryScreen.tsx
│   │   ├── NotesScreen.tsx
│   │   └── RemindersScreen.tsx
│   │
│   └── services/
│       ├── api.ts
│       ├── firebase.ts
│       └── notifications.ts
│
└── server/
    ├── package.json
    │
    └── src/
        ├── controllers/
        │   ├── chatController.ts
        │   └── transcriptionController.ts
        │
        ├── routes/
        │   ├── chatRoutes.ts
        │   └── transcriptionRoutes.ts
        │
        ├── services/
        │   ├── aiService.ts
        │   └── transcriptionService.ts
        │
        └── index.ts
```

## Installation

### 1. Clone the repository

```bash
git clone <repository-url>
cd lopputyo
```

### 2. Install mobile dependencies

```bash
npm install
```

### 3. Install backend dependencies

```bash
cd server
npm install
```

## Environment Variables

Environment files are not included in Git.

### Mobile

Create `.env.local` in the project root:

```env
EXPO_PUBLIC_API_URL=http://YOUR_COMPUTER_IP:3001
```

When testing with a physical phone, the phone and computer must be on the same local network.

### Backend

Create `server/.env`:

```env
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
GEMINI_MODEL=gemini-3.8-flash
```

API keys should never be committed to Git.

## Running the Application

### Start the backend

From the `server` directory:

```bash
npm run dev
```

The backend runs on:

```text
http://localhost:3001
```

Health endpoint:

```text
GET /health
```

### Start the mobile application

From the project root:

```bash
npx expo start
```

The application can then be opened with Expo Go on a mobile device.

## Backend Endpoints

### Health

```http
GET /health
```

Checks whether the backend is running.

### Chat

```http
POST /api/chat
```

Example request:

```json
{
  "message": "Hello JARVIS",
  "history": []
}
```

The endpoint can return either a normal AI message or a tool call.

### Audio Transcription

```http
POST /api/transcribe
```

Accepts an audio file as multipart form data and returns the transcription.

## Error Handling

The application includes handling for common errors such as:

- backend connection errors
- microphone permission errors
- transcription failures
- notification permission errors
- invalid reminder times
- Firebase write/delete failures

The user receives an alert when an operation cannot be completed.

## Security

Sensitive environment variables are excluded from Git using `.gitignore`.

The Gemini API key is stored only on the backend and is never sent to the mobile application.

Firebase rules used during development should be reviewed before using the application in a production environment.

## Current Limitations

This is a school project and not a production application.

Some limitations include:

- no user authentication
- notes and conversations are not separated by user accounts
- reminders use local device notifications
- the backend is currently intended to run locally
- Firebase configuration is designed for development use

## Future Improvements

Possible future improvements include:

- Firebase Authentication
- user-specific data
- cloud deployment for the backend
- improved voice interaction
- recurring reminders
- reminder editing
- conversation titles generated automatically by AI
- improved UI animations
- additional AI tools

## Purpose of the Project

The main goal was to build a mobile assistant that combines several mobile development concepts in one application.

The project includes:

- mobile UI development
- navigation
- REST API communication
- backend development
- AI integration
- speech processing
- local notifications
- persistent cloud data
- AI tool calling
- conversation context
- gesture-based interactions

The result is a functional personal assistant where AI is not only used for chat responses but can also trigger actions inside the mobile application.