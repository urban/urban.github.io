---
title: October 2026
description: Refining FiberIsle’s assessment process, building tools for agent collaboration, and exploring interface-first development.
createdAt: 2026-10-31
updatedAt: 2026-11-21
published: false
---

**Making the work easier to see**

October was split between client work through FiberIsle and building tools for my own practice. Across both, I kept returning to the same problem: making it easier to see what’s being proposed, review the evidence, and decide what should happen next.

### FiberIsle: From requirements to a useful decision

I spent part of the month refining FiberIsle’s solution assessments: understanding a client’s current workflow, describing the change they want, researching existing products, and comparing the options against their requirements. The work included local transcription and meeting-document workflows, alongside architecture and planning for an IoT monitoring pilot.

I also turned parts of that process into reusable templates and agent skills. A recurring correction was to keep the requirements close to what the client actually needed. It’s easy for an assessment to accumulate extra conditions and then reject useful options for failing them. I worked on making those distinctions clearer, including where the evidence supported a capability and where a question still needed an answer.

### TaskManager and Annotate: Directing and reviewing agent work

TaskManager became more useful as shared infrastructure this month. I worked on its local server, moved CLI ticket workflows through the HTTP API, and added a read-only browser for registered project stores with live updates. I was also using it to organize implementation work across these projects.

Annotate tackled another part of that loop: reviewing Markdown and getting feedback back to the agent working on it. October’s work connected durable review tasks to Pi through MCP tools and a Pi extension, added an `/annotate <file-path>` command, and made one local service work across multiple projects and sessions.

The practical question behind both projects is how to keep direction and feedback attached to the work as it moves between conversations, files, and tools.

### Scribe: Testing the pieces of a local transcription app

Scribe started taking concrete shape through a series of prototypes. I worked on local transcription, capturing microphone and system audio into separate WAV files, and reviewing speaker-labeled transcripts alongside their recordings. By the end of the month, the desktop app had a runnable shell and WAV transcription work that processed long recordings in bounded sections.

The larger goal is to move from meeting audio to a useful document while keeping a way to check the output against the transcript and recording. October was about testing the pieces of that idea and beginning to connect them. Speaker review, transcription quality, and the path to a finished meeting document still needed work.

### The Stack and a shared design vocabulary

I began The Stack to explain my preferred tools and give agents a repeatable way to set up projects. During October, I narrowed its purpose to a website explaining the choices, supported by skills for project setup, adoption, and updates. I also brought the website and skills onto a shared technology catalog.

Writing the explanations pushed me to clarify the values behind the choices: understandable systems, explicit state, useful feedback, and APIs that hide complexity. Alongside that work, I refined my design system’s shared theme primitives, typography, and component styling, and explored switching light and dark themes through CSS variables.

### Starting with something I can operate

Toward the end of October, I began formalizing an interface-first workflow with agents. Start with screens and journeys I can operate, use simulated behavior to make the experience reviewable, then progressively connect real implementations.

Scribe was a concrete place to explore that approach. I captured the method in research and reusable design, planning, and task-writing skills. An interactive interface helps me judge whether the experience makes sense; connecting each real capability is where I find out whether the underlying system works. I want the workflow to leave room for both discoveries.

### Smaller explorations

I also built a small town-map editor with seeded maps, roads, buildings, and camera controls, and refined a tabletop game concept around contested objectives and a shared hero roster. Both gave me other kinds of interactions to think through.

I started exploring a return to Swift and learning Rust, comparing their type systems with TypeScript and Effect as a way into native Mac development and, eventually, mobile apps. That was still a learning direction, rather than a finished project.
