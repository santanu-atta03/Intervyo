// import InterviewSession from '../models/InterviewSession.js';
// import Interview from '../models/Interview.js';
// import {
//   evaluateAnswer,
//   generateNextQuestion,
// } from '../config/openai.js';
// import { textToSpeech } from '../config/elevenlabs.js';

// const activeRooms = new Map();

// export default (io) => {
//   io.on('connection', (socket) => {
//     console.log('✅ New client connected:', socket.id);

//     // Helper to send AI message
//     const sendAIMessage = async (roomId, data, toSocket = null) => {
//       try {
//         console.log('📤 Sending AI message:', data.type);

//         // Try to generate audio
//         let audioBuffer = null;
//         try {
//           audioBuffer = await textToSpeech(data.message);
//         } catch (error) {
//           console.log('⚠️ TTS failed, using fallback');
//         }

//         const payload = audioBuffer ? {
//           ...data,
//           audioBase64: audioBuffer.toString('base64'),
//           hasAudio: true
//         } : {
//           ...data,
//           hasAudio: false,
//           useFallbackTTS: true
//         };

//         // Send message
//         if (toSocket) {
//           toSocket.emit('ai-message', payload);
//         } else {
//           io.to(roomId).emit('ai-message', payload);
//         }

//         console.log('✅ AI message sent');
//       } catch (error) {
//         console.error('❌ Error in sendAIMessage:', error);
//         // Send without audio as fallback
//         const payload = { ...data, hasAudio: false, useFallbackTTS: true };
//         if (toSocket) {
//           toSocket.emit('ai-message', payload);
//         } else {
//           io.to(roomId).emit('ai-message', payload);
//         }
//       }
//     };

//     // Join interview room
//     socket.on('join-room', async ({ roomId, userId }) => {
//       try {
//         socket.join(roomId);
//         activeRooms.set(socket.id, { roomId, userId });
//         console.log(`✅ User ${userId} joined room ${roomId}`);
//         socket.to(roomId).emit('user-joined', { userId, socketId: socket.id });
//       } catch (error) {
//         console.error('❌ Join room error:', error);
//         socket.emit('error', { message: 'Failed to join room' });
//       }
//     });

//     // Candidate ready - START INTERVIEW FLOW
//     socket.on('candidate-ready', async ({ sessionId, interviewId }) => {
//       try {
//         console.log('🎬 Starting interview:', { sessionId, interviewId });

//         const interview = await Interview.findById(interviewId);
//         const session = await InterviewSession.findById(sessionId);

//         if (!session || !interview) {
//           socket.emit('error', { message: 'Session or interview not found' });
//           return;
//         }

//         // Send ready acknowledgment
//         socket.emit('interview-ready', {
//           sessionId: session._id,
//           interviewId: interview._id
//         });

//         console.log('📢 Sending greeting...');

//         // GREETING
//         // const greetingMsg = `Hello! Welcome to your ${interview.role} interview. I'm your AI interviewer. Let's get started!`;
//         const greetingMsg = `Hello! Welcome `;

//         await sendAIMessage(socket.id, {
//           type: 'greeting',
//           message: greetingMsg,
//           timestamp: new Date()
//         }, socket);

//         // Save greeting
//         session.conversation.push({
//           speaker: 'ai',
//           message: greetingMsg,
//           type: 'greeting',
//           timestamp: new Date()
//         });
//         await session.save();

//         // Wait 3 seconds then send first question
//         setTimeout(async () => {
//           console.log('❓ Sending first question...');

//           const firstQ = "Tell me about yourself ";
//           // const firstQ = "Tell me about yourself and your experience in this field.";

//           await sendAIMessage(socket.id, {
//             type: 'question',
//             message: firstQ,
//             questionIndex: 0,
//             requiresCode: false,
//             timestamp: new Date()
//           }, socket);

//           // Save question
//           session.conversation.push({
//             speaker: 'ai',
//             message: firstQ,
//             type: 'question',
//             timestamp: new Date()
//           });
//           await session.save();

//           console.log('✅ First question sent');
//         }, 3000);

//       } catch (error) {
//         console.error('❌ Candidate ready error:', error);
//         socket.emit('error', { message: 'Failed to start interview' });
//       }
//     });

//     // Candidate answer - MAIN FLOW
//     socket.on('candidate-answer', async ({ sessionId, question, answer, questionIndex }) => {
//       try {
//         console.log('💬 Received answer for question', questionIndex);

//         const session = await InterviewSession.findById(sessionId).populate('interviewId');

//         if (!session) {
//           socket.emit('error', { message: 'Session not found' });
//           return;
//         }

//         // Send processing status
//         socket.emit('ai-status', {
//           status: 'processing',
//           message: 'Analyzing your response...'
//         });

//         // Save candidate answer IMMEDIATELY
//         session.conversation.push({
//           speaker: 'candidate',
//           message: answer,
//           type: 'answer',
//           timestamp: new Date()
//         });

//         // Evaluate answer with fallback
//         let evaluation;
//         try {
//           console.log('🔍 Evaluating answer...');
//           const context = `Role: ${session.interviewId.role}, Difficulty: ${session.interviewId.difficulty}`;
//           evaluation = await evaluateAnswer(question, answer, context);
//           console.log('✅ Evaluation done:', evaluation.score);
//         } catch (error) {
//           console.error('⚠️ Evaluation failed, using fallback');
//           evaluation = {
//             review: `Thank you for your answer. You provided a ${answer.length > 100 ? 'detailed' : 'good'} response.`,
//             score: answer.length > 100 ? 7 : 6,
//             strength: 'Clear communication',
//             improvement: 'Keep it up'
//           };
//         }

//         // Save evaluation
//         session.questionEvaluations.push({
//           question: question,
//           answer: answer,
//           score: evaluation.score,
//           maxScore: 10,
//           feedback: evaluation.review,
//           category: 'technical',
//           timestamp: new Date()
//         });

//         // Update scores
//         const evals = session.questionEvaluations;
//         if (evals.length > 0) {
//           const avgScore = evals.reduce((sum, e) => sum + e.score, 0) / evals.length;
//           session.technicalScore = avgScore;
//           session.communicationScore = Math.min(avgScore + 1, 10);
//           session.problemSolvingScore = avgScore;
//         }

//         session.currentQuestionIndex += 1;
//         await session.save();

//         // Send review (SHORT AND FAST)
//         setTimeout(async () => {
//           const reviewMsg = `Good! I'd rate that ${evaluation.score} out of 10. ${evaluation.strength}.`;

//           await sendAIMessage(socket.id, {
//             type: 'review',
//             message: reviewMsg,
//             score: evaluation.score,
//             strength: evaluation.strength,
//             improvement: evaluation.improvement,
//             timestamp: new Date()
//           }, socket);

//           // Save review
//           session.conversation.push({
//             speaker: 'ai',
//             message: reviewMsg,
//             type: 'feedback',
//             timestamp: new Date()
//           });
//           await session.save();

//           // IMMEDIATELY send next question after short delay
//           setTimeout(async () => {
//             console.log('❓ Generating next question...');

//             let nextQ;
//             try {
//               nextQ = await generateNextQuestion(
//                 session.questionEvaluations,
//                 session.interviewId.role,
//                 session.interviewId.difficulty
//               );
//             } catch (error) {
//               console.log('⚠️ Using fallback question');
//               const fallbackQuestions = [
//                 "What are your greatest strengths for this role?",
//                 "Tell me about a challenging project you worked on.",
//                 "How do you handle tight deadlines?",
//                 "What technologies are you most comfortable with?",
//                 "Describe your problem-solving approach.",
//                 "How do you stay updated with industry trends?",
//                 "Tell me about a time you failed and what you learned."
//               ];
//               nextQ = {
//                 question: fallbackQuestions[session.currentQuestionIndex % fallbackQuestions.length],
//                 type: 'behavioral',
//                 requiresCode: false
//               };
//             }

//             console.log('📤 Sending next question...');

//             await sendAIMessage(socket.id, {
//               type: 'question',
//               message: nextQ.question,
//               questionType: nextQ.type,
//               questionIndex: session.currentQuestionIndex,
//               requiresCode: nextQ.requiresCode || false,
//               timestamp: new Date()
//             }, socket);

//             // Save next question
//             session.conversation.push({
//               speaker: 'ai',
//               message: nextQ.question,
//               type: 'question',
//               timestamp: new Date()
//             });
//             await session.save();

//             console.log('✅ Next question sent, ready for answer');

//           }, 2000); // 2 seconds after review

//         }, 1000); // 1 second to "think"

//       } catch (error) {
//         console.error('❌ Answer processing error:', error);
//         socket.emit('error', {
//           message: 'Failed to process answer. Please try again.',
//           details: error.message
//         });

//         // Send a fallback question anyway to keep flow going
//         setTimeout(async () => {
//           await sendAIMessage(socket.id, {
//             type: 'question',
//             message: "Let's continue. Tell me about your technical skills.",
//             questionIndex: session?.currentQuestionIndex || 0,
//             requiresCode: false,
//             timestamp: new Date()
//           }, socket);
//         }, 2000);
//       }
//     });

//     // Code submission
//     socket.on('submit-code', async ({ sessionId, question, code, language }) => {
//       try {
//         console.log('💻 Code submission received');

//         const session = await InterviewSession.findById(sessionId).populate('interviewId');

//         if (!session) {
//           socket.emit('error', { message: 'Session not found' });
//           return;
//         }

//         socket.emit('ai-status', {
//           status: 'processing',
//           message: 'Reviewing your code...'
//         });

//         const context = `Role: ${session.interviewId.role}, Language: ${language}`;

//         let evaluation;
//         try {
//           evaluation = await evaluateAnswer(question, 'Code submission', context, code);
//         } catch (error) {
//           evaluation = {
//             review: 'Thank you for your code submission. The implementation looks good!',
//             score: 7,
//             strength: 'Code structure',
//             improvement: 'Consider edge cases'
//           };
//         }

//         // Save code submission
//         session.codeSubmissions.push({
//           questionId: String(session.currentQuestionIndex),
//           question: question,
//           code: code,
//           language: language,
//           score: evaluation.score,
//           feedback: evaluation.review,
//           submittedAt: new Date()
//         });

//         session.questionEvaluations.push({
//           question: question,
//           answer: `Code in ${language}`,
//           score: evaluation.score,
//           maxScore: 10,
//           feedback: evaluation.review,
//           category: 'coding',
//           timestamp: new Date()
//         });

//         await session.save();

//         // Send code review
//         setTimeout(async () => {
//           const codeReviewMsg = `Great! Your code scores ${evaluation.score}/10. ${evaluation.strength}.`;

//           await sendAIMessage(socket.id, {
//             type: 'code-review',
//             message: codeReviewMsg,
//             score: evaluation.score,
//             strength: evaluation.strength,
//             improvement: evaluation.improvement,
//             timestamp: new Date()
//           }, socket);

//           session.conversation.push({
//             speaker: 'ai',
//             message: codeReviewMsg,
//             type: 'feedback',
//             timestamp: new Date()
//           });
//           await session.save();
//         }, 1500);

//       } catch (error) {
//         console.error('❌ Code submission error:', error);
//         socket.emit('error', { message: 'Failed to process code' });
//       }
//     });

//     // End interview
//     socket.on('end-interview', async ({ sessionId, interviewId }) => {
//       try {
//         console.log('🏁 Ending interview');

//         const closingMsg = "Thank you for your time! I'll prepare your feedback now.";

//         await sendAIMessage(socket.id, {
//           type: 'closing',
//           message: closingMsg,
//           timestamp: new Date()
//         }, socket);

//         const session = await InterviewSession.findById(sessionId);
//         if (session) {
//           session.conversation.push({
//             speaker: 'ai',
//             message: closingMsg,
//             type: 'closing',
//             timestamp: new Date()
//           });
//           session.sessionStatus = 'completed';
//           await session.save();
//         }

//         setTimeout(() => {
//           socket.emit('interview-ended', { sessionId, interviewId });
//         }, 3000);
//       } catch (error) {
//         console.error('❌ End interview error:', error);
//         socket.emit('error', { message: 'Failed to end interview' });
//       }
//     });

//     // WebRTC signaling
//     socket.on('offer', ({ to, offer }) => {
//       socket.to(to).emit('offer', { from: socket.id, offer });
//     });

//     socket.on('answer', ({ to, answer }) => {
//       socket.to(to).emit('answer', { from: socket.id, answer });
//     });

//     socket.on('ice-candidate', ({ to, candidate }) => {
//       socket.to(to).emit('ice-candidate', { from: socket.id, candidate });
//     });

//     // Disconnect handler
//     socket.on('disconnect', () => {
//       const roomData = activeRooms.get(socket.id);
//       if (roomData) {
//         socket.to(roomData.roomId).emit('user-left', { socketId: socket.id });
//         activeRooms.delete(socket.id);
//       }
//       console.log('❌ Client disconnected:', socket.id);
//     });
//   });
// };

// import InterviewSession from '../models/InterviewSession.js';
// import Interview from '../models/Interview.js';
// import User from '../models/User.model.js'
// import {
//   evaluateAnswer,
//   generateNextQuestion,
// } from '../config/openai.js';
// import { textToSpeech } from '../config/elevenlabs.js';
// import {
//   calculateXP,
//   checkAndAwardBadges,
//   updateUserStreak
// } from '../services/gamification.service.js';
// import { updateUserStreakAndStats } from '../controllers/aiController.js';
// const activeRooms = new Map();

// export default (io) => {
//   io.on('connection', (socket) => {
//     console.log('✅ New client connected:', socket.id);

//     // Helper to send AI message
//     const sendAIMessage = async (roomId, data, toSocket = null) => {
//       try {
//         console.log('📤 Sending AI message:', data.type);

//         let audioBuffer = null;
//         try {
//           audioBuffer = await textToSpeech(data.message);
//         } catch (error) {
//           console.log('⚠️ TTS failed, using fallback');
//         }

//         const payload = audioBuffer ? {
//           ...data,
//           audioBase64: audioBuffer.toString('base64'),
//           hasAudio: true
//         } : {
//           ...data,
//           hasAudio: false,
//           useFallbackTTS: true
//         };

//         if (toSocket) {
//           toSocket.emit('ai-message', payload);
//         } else {
//           io.to(roomId).emit('ai-message', payload);
//         }

//         console.log('✅ AI message sent');
//       } catch (error) {
//         console.error('❌ Error in sendAIMessage:', error);
//         const payload = { ...data, hasAudio: false, useFallbackTTS: true };
//         if (toSocket) {
//           toSocket.emit('ai-message', payload);
//         } else {
//           io.to(roomId).emit('ai-message', payload);
//         }
//       }
//     };

//     // Join interview room
//     socket.on('join-room', async ({ roomId, userId }) => {
//       try {
//         socket.join(roomId);
//         activeRooms.set(socket.id, { roomId, userId });
//         console.log(`✅ User ${userId} joined room ${roomId}`);
//         socket.to(roomId).emit('user-joined', { userId, socketId: socket.id });
//       } catch (error) {
//         console.error('❌ Join room error:', error);
//         socket.emit('error', { message: 'Failed to join room' });
//       }
//     });

//     // Candidate ready - START INTERVIEW FLOW
//     socket.on('candidate-ready', async ({ sessionId, interviewId }) => {
//       try {
//         console.log('🎬 Starting interview:', { sessionId, interviewId });

//         const interview = await Interview.findById(interviewId);
//         const session = await InterviewSession.findById(sessionId);

//         if (!session || !interview) {
//           socket.emit('error', { message: 'Session or interview not found' });
//           return;
//         }

//         socket.emit('interview-ready', {
//           sessionId: session._id,
//           interviewId: interview._id
//         });

//         console.log('📢 Sending greeting...');

//         const greetingMsg = `Hello! Welcome to your ${interview.role} interview. I'm your AI interviewer, and I'm excited to learn more about you today. Let's have a great conversation!`;

//         await sendAIMessage(socket.id, {
//           type: 'greeting',
//           message: greetingMsg,
//           timestamp: new Date()
//         }, socket);

//         session.conversation.push({
//           speaker: 'ai',
//           message: greetingMsg,
//           type: 'greeting',
//           timestamp: new Date()
//         });
//         await session.save();

//         setTimeout(async () => {
//           console.log('❓ Sending first question...');

//           const firstQ = "Let's start with you telling me about yourself and your experience in this field. What draws you to this role?";

//           await sendAIMessage(socket.id, {
//             type: 'question',
//             message: firstQ,
//             questionIndex: 0,
//             requiresCode: false,
//             timestamp: new Date()
//           }, socket);

//           session.conversation.push({
//             speaker: 'ai',
//             message: firstQ,
//             type: 'question',
//             timestamp: new Date()
//           });
//           await session.save();

//           console.log('✅ First question sent');
//         }, 3000);

//       } catch (error) {
//         console.error('❌ Candidate ready error:', error);
//         socket.emit('error', { message: 'Failed to start interview' });
//       }
//     });

//     // Candidate answer - MAIN FLOW
//     socket.on('candidate-answer', async ({ sessionId, question, answer, questionIndex }) => {
//       try {
//         console.log('💬 Received answer for question', questionIndex);

//         const session = await InterviewSession.findById(sessionId).populate('interviewId');

//         if (!session) {
//           socket.emit('error', { message: 'Session not found' });
//           return;
//         }

//         socket.emit('ai-status', {
//           status: 'processing',
//           message: 'Analyzing your response...'
//         });

//         // Save candidate answer
//         session.conversation.push({
//           speaker: 'candidate',
//           message: answer,
//           type: 'answer',
//           timestamp: new Date()
//         });

//         // Evaluate answer with conversational feedback
//         let evaluation;
//         try {
//           console.log('🔍 Evaluating answer...');
//           const context = `Role: ${session.interviewId.role}, Difficulty: ${session.interviewId.difficulty}`;
//           evaluation = await evaluateAnswer(question, answer, context);
//           console.log('✅ Evaluation done:', evaluation);
//         } catch (error) {
//           console.error('⚠️ Evaluation failed, using fallback');
//           evaluation = {
//             review: getConversationalFeedback(answer),
//             score: answer.length > 150 ? 8 : 6,
//             strength: 'Clear communication',
//             improvement: 'Keep elaborating on your experiences'
//           };
//         }

//         // Save evaluation
//         session.questionEvaluations.push({
//           question: question,
//           answer: answer,
//           score: evaluation.score,
//           maxScore: 10,
//           feedback: evaluation.review,
//           category: 'technical',
//           timestamp: new Date()
//         });

//         // Update scores
//         const evals = session.questionEvaluations;
//         if (evals.length > 0) {
//           const avgScore = evals.reduce((sum, e) => sum + e.score, 0) / evals.length;
//           session.technicalScore = avgScore;
//           session.communicationScore = Math.min(avgScore + 1, 10);
//           session.problemSolvingScore = avgScore;
//         }

//         session.currentQuestionIndex += 1;
//         await session.save();

//         // Send natural conversational review
//         setTimeout(async () => {
//           const reviewMsg = getNaturalReview(evaluation);

//           await sendAIMessage(socket.id, {
//             type: 'review',
//             message: reviewMsg,
//             score: evaluation.score,
//             strength: evaluation.strength,
//             improvement: evaluation.improvement,
//             timestamp: new Date()
//           }, socket);

//           session.conversation.push({
//             speaker: 'ai',
//             message: reviewMsg,
//             type: 'feedback',
//             timestamp: new Date()
//           });
//           await session.save();

//           // Send next question
//           setTimeout(async () => {
//             console.log('❓ Generating next question...');

//             let nextQ;
//             try {
//               nextQ = await generateNextQuestion(
//                 session.questionEvaluations,
//                 session.interviewId.role,
//                 session.interviewId.difficulty
//               );
//             } catch (error) {
//               console.log('⚠️ Using fallback question');
//               nextQ = getFallbackQuestion(session.currentQuestionIndex, session.interviewId.difficulty);
//             }

//             console.log('📤 Sending next question...');

//             await sendAIMessage(socket.id, {
//               type: 'question',
//               message: nextQ.question,
//               questionType: nextQ.type,
//               questionIndex: session.currentQuestionIndex,
//               requiresCode: nextQ.requiresCode || false,
//               timestamp: new Date()
//             }, socket);

//             session.conversation.push({
//               speaker: 'ai',
//               message: nextQ.question,
//               type: 'question',
//               timestamp: new Date()
//             });
//             await session.save();

//             console.log('✅ Next question sent');

//           }, 2000);

//         }, 1000);

//       } catch (error) {
//         console.error('❌ Answer processing error:', error);
//         socket.emit('error', {
//           message: 'Failed to process answer. Please try again.',
//           details: error.message
//         });

//         setTimeout(async () => {
//           await sendAIMessage(socket.id, {
//             type: 'question',
//             message: "Let's continue. Tell me about a challenging project you've worked on.",
//             questionIndex: session?.currentQuestionIndex || 0,
//             requiresCode: false,
//             timestamp: new Date()
//           }, socket);
//         }, 2000);
//       }
//     });

//     // Code submission
//     socket.on('submit-code', async ({ sessionId, question, code, language }) => {
//       try {
//         console.log('💻 Code submission received');

//         const session = await InterviewSession.findById(sessionId).populate('interviewId');

//         if (!session) {
//           socket.emit('error', { message: 'Session not found' });
//           return;
//         }

//         socket.emit('ai-status', {
//           status: 'processing',
//           message: 'Reviewing your code...'
//         });

//         const context = `Role: ${session.interviewId.role}, Language: ${language}`;

//         let evaluation;
//         try {
//           evaluation = await evaluateAnswer(question, 'Code submission', context, code);
//         } catch (error) {
//           evaluation = {
//             review: 'Thanks for sharing your solution! The code structure looks solid.',
//             score: 7,
//             strength: 'Code organization',
//             improvement: 'Consider edge cases'
//           };
//         }

//         session.codeSubmissions.push({
//           questionId: String(session.currentQuestionIndex),
//           question: question,
//           code: code,
//           language: language,
//           score: evaluation.score,
//           feedback: evaluation.review,
//           submittedAt: new Date()
//         });

//         session.questionEvaluations.push({
//           question: question,
//           answer: `Code in ${language}`,
//           score: evaluation.score,
//           maxScore: 10,
//           feedback: evaluation.review,
//           category: 'coding',
//           timestamp: new Date()
//         });

//         await session.save();

//         setTimeout(async () => {
//           const codeReviewMsg = getCodeReview(evaluation);

//           await sendAIMessage(socket.id, {
//             type: 'code-review',
//             message: codeReviewMsg,
//             score: evaluation.score,
//             strength: evaluation.strength,
//             improvement: evaluation.improvement,
//             timestamp: new Date()
//           }, socket);

//           session.conversation.push({
//             speaker: 'ai',
//             message: codeReviewMsg,
//             type: 'feedback',
//             timestamp: new Date()
//           });
//           await session.save();
//         }, 1500);

//       } catch (error) {
//         console.error('❌ Code submission error:', error);
//         socket.emit('error', { message: 'Failed to process code' });
//       }
//     });

//     // End interview
//     // socket.on('end-interview', async ({ sessionId, interviewId }) => {
//     //   try {
//     //     console.log('🏁 Ending interview');

//     //     const closingMsg = "Thank you so much for your time today! You've shared some great insights. I'll now compile your feedback report.";

//     //     await sendAIMessage(socket.id, {
//     //       type: 'closing',
//     //       message: closingMsg,
//     //       timestamp: new Date()
//     //     }, socket);

//     //     const session = await InterviewSession.findById(sessionId);
//     //     if (session) {
//     //       session.conversation.push({
//     //         speaker: 'ai',
//     //         message: closingMsg,
//     //         type: 'closing',
//     //         timestamp: new Date()
//     //       });
//     //       session.sessionStatus = 'completed';
//     //       await session.save();
//     //     }

//     //     setTimeout(() => {
//     //       socket.emit('interview-ended', { sessionId, interviewId });
//     //     }, 3000);
//     //   } catch (error) {
//     //     console.error('❌ End interview error:', error);
//     //     socket.emit('error', { message: 'Failed to end interview' });
//     //   }
//     // });

//     socket.on('end-interview', async ({ sessionId, interviewId }) => {
//       try {
//         console.log('🏁 Ending interview with gamification');

//         const session = await InterviewSession.findById(sessionId);
//         const interview = await Interview.findById(interviewId);

//         if (!session || !interview) {
//           socket.emit('error', { message: 'Session or interview not found' });
//           return;
//         }

//         // 1. Update interview status
//         interview.status = 'completed';
//         interview.completedAt = new Date();

//         // Calculate overall score from evaluations
//         const evaluations = session.questionEvaluations;
//         if (evaluations.length > 0) {
//           const totalScore = evaluations.reduce((sum, e) => sum + e.score, 0);
//           const avgScore = (totalScore / evaluations.length) * 10; // Convert to 0-100
//           interview.overallScore = Math.round(avgScore);
//         } else {
//           interview.overallScore = 0;
//         }

//         await interview.save();

//         // 2. Update session status
//         session.sessionStatus = 'completed';
//         await session.save();

//         // 3. CALCULATE AND AWARD XP
//         const xpBreakdown = calculateXP(interview, session);
//         console.log('💎 XP Breakdown:', xpBreakdown);

//         // 4. UPDATE USER WITH XP
//         const user = await User.findById(interview.userId);
//         if (!user) {
//           console.error('User not found');
//           socket.emit('interview-ended', { sessionId, interviewId });
//           return;
//         }

//         const oldLevel = user.stats.level;
//         const oldXP = user.stats.xpPoints;

//         // Add XP
//         user.stats.xpPoints += xpBreakdown.totalXP;
//         user.stats.totalInterviews = (user.stats.totalInterviews || 0) + 1;

//         // Calculate new level (500 XP per level)
//         const newLevel = Math.floor(user.stats.xpPoints / 500) + 1;
//         const leveledUp = newLevel > oldLevel;

//         if (leveledUp) {
//           user.stats.level = newLevel;
//           console.log(`🎉 LEVEL UP! ${oldLevel} → ${newLevel}`);
//         }

//         // 5. UPDATE STREAK
//         const streakData = await updateUserStreakAndStats(user);
//         console.log('🔥 Streak updated:', streakData);

//         await user.save();

//         // 6. CHECK AND AWARD BADGES
//         const { newBadges, totalXPAwarded } = await checkAndAwardBadges(interview.userId);
//         console.log('🏆 New badges awarded:', newBadges.length);

//         if (totalXPAwarded > 0) {
//           // Refresh user to get updated stats after badge XP
//           const updatedUser = await User.findById(interview.userId);
//           const finalLevel = Math.floor(updatedUser.stats.xpPoints / 500) + 1;

//           if (finalLevel > newLevel) {
//             console.log(`🎉 BONUS LEVEL UP from badges! ${newLevel} → ${finalLevel}`);
//           }
//         }

//         // 7. EMIT GAMIFICATION UPDATES TO CLIENT
//         socket.emit('gamification-update', {
//           xpEarned: xpBreakdown.totalXP,
//           xpBreakdown: xpBreakdown,
//           totalXP: user.stats.xpPoints,
//           level: user.stats.level,
//           leveledUp: leveledUp,
//           oldLevel: oldLevel,
//           newLevel: user.stats.level,
//           streak: user.stats.streak,
//           streakIncreased: streakData.streakIncreased,
//           newBadges: newBadges,
//           badgeXP: totalXPAwarded
//         });

//         // 8. Send closing message
//         const closingMsg = `Amazing work! Let me prepare your detailed feedback.`;

//         await sendAIMessage(socket.id, {
//           type: 'closing',
//           message: closingMsg,
//           timestamp: new Date()
//         }, socket);

//         session.conversation.push({
//           speaker: 'ai',
//           message: closingMsg,
//           type: 'closing',
//           timestamp: new Date()
//         });
//         await session.save();

//         // 9. Redirect to results after delay
//         setTimeout(() => {
//           socket.emit('interview-ended', {
//             sessionId,
//             interviewId,
//             gamification: {
//               xpEarned: xpBreakdown.totalXP,
//               leveledUp,
//               newLevel: user.stats.level,
//               badges: newBadges
//             }
//           });
//         }, 4000);

//       } catch (error) {
//         console.error('❌ End interview error:', error);
//         socket.emit('error', { message: 'Failed to end interview' });
//       }
//     });

//     // WebRTC signaling
//     socket.on('offer', ({ to, offer }) => {
//       socket.to(to).emit('offer', { from: socket.id, offer });
//     });

//     socket.on('answer', ({ to, answer }) => {
//       socket.to(to).emit('answer', { from: socket.id, answer });
//     });

//     socket.on('ice-candidate', ({ to, candidate }) => {
//       socket.to(to).emit('ice-candidate', { from: socket.id, candidate });
//     });

//     socket.on('disconnect', () => {
//       const roomData = activeRooms.get(socket.id);
//       if (roomData) {
//         socket.to(roomData.roomId).emit('user-left', { socketId: socket.id });
//         activeRooms.delete(socket.id);
//       }
//       console.log('❌ Client disconnected:', socket.id);
//     });
//   });
// };

// // Helper functions for natural conversational feedback
// function getNaturalReview(evaluation) {
//   const score = evaluation.score;
//   const strength = evaluation.strength;

//   if (score >= 9) {
//     return `Excellent answer! ${evaluation.review} ${strength ? `I especially liked your ${strength.toLowerCase()}.` : ''} That's exactly the kind of depth I was looking for.`;
//   } else if (score >= 7) {
//     return `Great response! ${evaluation.review} ${strength ? `Your ${strength.toLowerCase()} really stood out.` : ''} Keep up that level of detail.`;
//   } else if (score >= 5) {
//     return `Good start! ${evaluation.review} ${strength ? `I appreciate your ${strength.toLowerCase()}.` : ''} ${evaluation.improvement ? `For next time, try to ${evaluation.improvement.toLowerCase()}.` : ''}`;
//   } else {
//     return `Thank you for sharing. ${evaluation.review} ${evaluation.improvement ? `I'd encourage you to ${evaluation.improvement.toLowerCase()}.` : ''} Let's move forward.`;
//   }
// }

// function getCodeReview(evaluation) {
//   const score = evaluation.score;

//   if (score >= 9) {
//     return `Impressive code! ${evaluation.review} Your implementation shows strong problem-solving skills. ${evaluation.strength ? `The ${evaluation.strength.toLowerCase()} is particularly well done.` : ''}`;
//   } else if (score >= 7) {
//     return `Nice work on this solution! ${evaluation.review} ${evaluation.strength ? `I like your approach to ${evaluation.strength.toLowerCase()}.` : ''} ${evaluation.improvement ? `One thing to consider: ${evaluation.improvement.toLowerCase()}.` : ''}`;
//   } else {
//     return `Thanks for your solution. ${evaluation.review} ${evaluation.improvement ? `For improvement, think about ${evaluation.improvement.toLowerCase()}.` : ''} Let's continue.`;
//   }
// }

// function getConversationalFeedback(answer) {
//   const length = answer.length;
//   if (length > 200) {
//     return "That was a very thorough explanation. You covered multiple aspects clearly.";
//   } else if (length > 100) {
//     return "Good answer. You touched on the key points effectively.";
//   } else {
//     return "Thank you for that. Could you elaborate a bit more in your next responses?";
//   }
// }

// function getFallbackQuestion(index, difficulty) {
//   const questions = {
//     easy: [
//       { question: "What are your greatest strengths for this role?", type: "behavioral", requiresCode: false },
//       { question: "Tell me about a project you're proud of.", type: "behavioral", requiresCode: false },
//       { question: "How do you handle constructive criticism?", type: "behavioral", requiresCode: false },
//       { question: "Can you write a function to reverse a string? Let me see your code.", type: "coding", requiresCode: true },
//     ],
//     medium: [
//       { question: "Describe a challenging technical problem you solved recently.", type: "technical", requiresCode: false },
//       { question: "How do you approach debugging complex issues?", type: "technical", requiresCode: false },
//       { question: "Tell me about a time you had to learn a new technology quickly.", type: "behavioral", requiresCode: false },
//       { question: "Can you implement a function to find duplicates in an array? Show me your solution.", type: "coding", requiresCode: true },
//     ],
//     hard: [
//       { question: "Explain how you would design a scalable system architecture.", type: "technical", requiresCode: false },
//       { question: "Describe your experience with performance optimization.", type: "technical", requiresCode: false },
//       { question: "How do you handle technical debt in large projects?", type: "technical", requiresCode: false },
//       { question: "Implement a debounce function. Let's see your code.", type: "coding", requiresCode: true },
//     ]
//   };

//   const difficultyQuestions = questions[difficulty] || questions.medium;
//   return difficultyQuestions[index % difficultyQuestions.length];
// }

// ============================================
// COMPLETE SOCKET HANDLER WITH DYNAMIC QUESTION FLOW
// sockets/interviewSocket.js
// ============================================

// ============================================
// ENHANCED SOCKET HANDLER
// File: sockets/interviewSocket.js
// ============================================

import InterviewSession from "../models/InterviewSession.js";
import Interview from "../models/Interview.model.js";
import jwt from "jsonwebtoken";
import User from "../models/User.model.js";
import { calculateAge, getMinimumUserAge } from "../utils/ageVerification.js";
import { textToSpeech } from "../config/elevenlabs.js";
import answerEvaluator from "../services/answerEvaluator.js";
import {
  getInterviewDetails,
} from "../utils/interviewConfig.js";
import {
  calculateXP,
  checkAndAwardBadges,
  updateUserStreak,
} from "../services/gamification.service.js";
import {
  CodeExecutionUnavailableError,
  executeQuestionCode,
} from "../services/codeExecution.service.js";
import AnswerSubmission from "../models/AnswerSubmission.model.js";
import AnswerEvaluation from "../models/AnswerEvaluation.model.js";
import CodingExecution from "../models/CodingExecution.model.js";
import interviewCompletionService from "../services/interviewCompletion.service.js";
import {
  LIFECYCLE_STATES,
  recordInterviewEvent,
  transitionSessionState,
} from "../services/interviewStateMachine.js";
import {
  computeOverallDeadline,
  computeQuestionTimingPlan,
  getTimerPolicy,
  startAnswerWindow,
  validateSubmissionTiming,
} from "../services/interviewTimer.service.js";

// ============================================
// ACTIVE SESSIONS TRACKING
// ============================================
const activeSessions = new Map(); // sessionId -> question plan and progress
const questionTimers = new Map(); // sessionId -> timer
const performanceCache = new Map(); // sessionId -> performance stats
const socketToSession = new Map(); // socket.id -> sessionId
const codeRunTimestamps = new Map();
const SPEECH_TIMEOUT_MS = 8000;
const CODE_RUNS_PER_MINUTE = 8;
const DISCONNECT_COMPLETION_GRACE_MS = 5000;
let deadlineSweepTimer = null;
let disconnectSweepTimer = null;

function assertCodeRunRateLimit(userId) {
  const now = Date.now();
  const recentRuns = (codeRunTimestamps.get(userId) || []).filter(
    (timestamp) => now - timestamp < 60_000,
  );
  if (recentRuns.length >= CODE_RUNS_PER_MINUTE) {
    codeRunTimestamps.set(userId, recentRuns);
    throw new Error("Code execution rate limit reached. Try again shortly.");
  }
  recentRuns.push(now);
  codeRunTimestamps.set(userId, recentRuns);
}

async function finalizeExpiredInterviews() {
  const now = new Date();
  const expiredInterviews = await Interview.find({
    status: "in-progress",
    $expr: {
      $lte: [
        {
          $ifNull: [
            "$deadlineAt",
            {
              $add: [
                "$startTime",
                { $multiply: [{ $ifNull: ["$config.duration", 30] }, 60_000] },
              ],
            },
          ],
        },
        now,
      ],
    },
  }).select("_id userId startTime createdAt config deadlineAt");

  for (const interview of expiredInterviews) {
    const deadlineAt = getInterviewDeadline(interview);
    const finishedInterview = await Interview.findOneAndUpdate(
      { _id: interview._id, status: "in-progress" },
      {
        $set: {
          status: "completed",
          deadlineAt,
          endTime: now,
          totalDuration: interview.startTime
            ? Math.max(0, Math.floor((now - interview.startTime) / 1000))
            : 0,
        },
      },
      { new: true },
    );
    if (finishedInterview) {
      await InterviewSession.findOneAndUpdate(
        {
          interviewId: interview._id,
          userId: interview.userId,
          sessionStatus: "active",
        },
        {
          $set: { sessionStatus: "completed" },
          $unset: { disconnectExpiresAt: 1 },
        },
        { new: true },
      );
    }
  }
}

async function finalizeDisconnectedInterviews() {
  const now = new Date();
  const disconnectedSessions = await InterviewSession.find({
    sessionStatus: "active",
    disconnectExpiresAt: { $ne: null, $lte: now },
  })
    .sort({ disconnectExpiresAt: 1 })
    .limit(50);

  for (const session of disconnectedSessions) {
    try {
      const interview = await Interview.findOne({
        _id: session.interviewId,
        userId: session.userId,
      });
      if (!interview || interview.status !== "in-progress") continue;
      await completeInterview(
        { emit: () => {} },
        session,
        interview,
        null,
        { disconnectedOnly: true },
      );
    } catch (error) {
      console.error("Could not finalize disconnected interview:", error);
    }
  }
}

function withTimeout(promise, timeoutMs, message) {
  let timeoutId;
  const timeout = new Promise((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error(message)), timeoutMs);
  });

  return Promise.race([promise, timeout]).finally(() =>
    clearTimeout(timeoutId),
  );
}

function clearQuestionTimers(sessionId) {
  const prefix = `${sessionId}-`;
  for (const key of questionTimers.keys()) {
    if (key.startsWith(prefix)) questionTimers.delete(key);
  }
}

function getInterviewDeadline(interview) {
  return computeOverallDeadline(interview);
}

async function claimQuestionSubmission(
  sessionId,
  userId,
  questionIndex,
  idempotencyKey,
) {
  const claimedAt = new Date();
  const claimFilter = {
    _id: sessionId,
    userId,
    "questionEvaluations.questionNumber": { $ne: questionIndex + 1 },
    submissionLocks: {
      $not: { $elemMatch: { questionIndex, status: "processing" } },
    },
  };
  const lock = {
    questionIndex,
    idempotencyKey,
    status: "processing",
    claimedAt,
  };

  let session = await InterviewSession.findOneAndUpdate(
    claimFilter,
    { $push: { submissionLocks: lock } },
    { new: true },
  );
  if (session) return { session, claimed: true };

  const staleBefore = new Date(claimedAt.getTime() - 5 * 60 * 1000);
  session = await InterviewSession.findOneAndUpdate(
    {
      _id: sessionId,
      userId,
      "questionEvaluations.questionNumber": { $ne: questionIndex + 1 },
      submissionLocks: {
        $elemMatch: {
          questionIndex,
          status: "processing",
          claimedAt: { $lt: staleBefore },
        },
      },
    },
    {
      $set: {
        "submissionLocks.$.idempotencyKey": idempotencyKey,
        "submissionLocks.$.claimedAt": claimedAt,
      },
    },
    { new: true },
  );
  if (session) return { session, claimed: true };

  session = await InterviewSession.findOne({ _id: sessionId, userId });
  const evaluation = session?.questionEvaluations?.find(
    (item) => item.questionNumber === questionIndex + 1,
  );
  const activeLock = session?.submissionLocks?.find(
    (item) =>
      item.questionIndex === questionIndex && item.status === "processing",
  );

  return {
    session,
    claimed: false,
    completed: Boolean(evaluation),
    processing: Boolean(activeLock),
  };
}

async function releaseQuestionSubmission(
  sessionId,
  userId,
  questionIndex,
  idempotencyKey,
) {
  await InterviewSession.findOneAndUpdate(
    { _id: sessionId, userId },
    {
      $pull: {
        submissionLocks: { questionIndex, idempotencyKey },
      },
    },
    { new: true },
  );
}

function getInterviewQuestions(interview) {
  return (interview.rounds || []).flatMap((round) => round.questions || []);
}

async function addAdaptiveFollowUp(session, sourceQuestion, evaluation) {
  const maximumFollowUps = 2;
  const followUpText = evaluation.recommendedFollowUp?.trim();
  const currentDepth = Number(sourceQuestion.followUpDepth || 0);
  if (
    !evaluation.needsFollowUp ||
    !followUpText ||
    followUpText.length < 12 ||
    followUpText.length > 400 ||
    currentDepth >= 1 ||
    session.adaptiveFollowUpsAsked >= maximumFollowUps ||
    sourceQuestion.type === "coding"
  ) {
    return false;
  }

  const alreadyAsked = (session.conversation || []).some(
    (message) =>
      message.type === "question" &&
      message.content.trim().toLowerCase() === followUpText.toLowerCase(),
  );
  if (alreadyAsked) return false;

  const sourceRound = (session.interviewId.rounds || []).find((round) =>
    round.questions?.some(
      (question) => question.questionId === sourceQuestion.questionId,
    ),
  );
  if (!sourceRound) return false;

  const localIndex = sourceRound.questions.findIndex(
    (question) => question.questionId === sourceQuestion.questionId,
  );
  const score = Number(evaluation.overallScore) || 0;
  const difficultyOrder = ["easy", "medium", "hard", "expert"];
  const currentDifficulty = sourceQuestion.difficulty || "medium";
  const difficultyIndex = Math.max(
    0,
    difficultyOrder.indexOf(currentDifficulty),
  );
  const nextDifficulty =
    score >= 85
      ? difficultyOrder[Math.min(difficultyOrder.length - 1, difficultyIndex + 1)]
      : score < 50
        ? difficultyOrder[Math.max(0, difficultyIndex - 1)]
        : currentDifficulty;
  const followUp = {
    questionId: `adaptive_${session._id}_${Date.now()}`,
    question: followUpText,
    type: sourceQuestion.type,
    difficulty: nextDifficulty,
    parentQuestionId: sourceQuestion.questionId,
    isFollowUp: true,
    followUpDepth: currentDepth + 1,
    expectedAnswer: "",
    hints: [],
    tags: sourceQuestion.tags || [],
    evaluationCriteria: sourceQuestion.evaluationCriteria || [
      "Relevance",
      "Accuracy",
      "Clarity",
    ],
    metadata: {
      timeLimit: sourceQuestion.metadata?.timeLimit || 180,
      maxHints: 0,
      skippable: false,
    },
  };
  sourceRound.questions.splice(localIndex + 1, 0, followUp);
  session.adaptiveFollowUpsAsked =
    (session.adaptiveFollowUpsAsked || 0) + 1;
  session.stats.totalQuestions = getInterviewQuestions(
    session.interviewId,
  ).length;
  session.interviewId.performance.totalQuestions =
    session.stats.totalQuestions;
  await Promise.all([session.save(), session.interviewId.save()]);
  return true;
}

function getQuestionPlan(interview) {
  const questions = getInterviewQuestions(interview);
  return {
    totalQuestions: questions.length,
    technical: questions.filter((question) => question.type === "technical").length,
    behavioral: questions.filter((question) => question.type === "behavioral").length,
    coding: questions.filter((question) => question.type === "coding").length,
  };
}

// ============================================
// QUESTION GENERATION STRATEGY
// ============================================
const QUESTION_CATEGORIES = {
  GREETING: "greeting",
  TECHNICAL: "technical",
  BEHAVIORAL: "behavioral",
  CODING: "coding",
  PROBLEM_SOLVING: "problem-solving",
  CLOSING: "closing",
};

// ============================================
// PERFORMANCE TRACKING
// ============================================
function updatePerformanceMetrics(sessionId, evaluation) {
  const metrics = performanceCache.get(sessionId) || {
    scores: [],
    technicalScores: [],
    behavioralScores: [],
    codingScores: [],
    perfectAnswers: 0,
    streak: 0,
  };

  metrics.scores.push(evaluation.score);

  if (
    evaluation.category === "technical" ||
    evaluation.category === "system-design"
  ) {
    metrics.technicalScores.push(evaluation.score);
  } else if (evaluation.category === "behavioral") {
    metrics.behavioralScores.push(evaluation.score);
  } else if (evaluation.category === "coding") {
    metrics.codingScores.push(evaluation.score);
  }

  if (evaluation.score === 10) {
    metrics.perfectAnswers++;
  }

  if (evaluation.score >= 7) {
    metrics.streak++;
  } else {
    metrics.streak = 0;
  }

  performanceCache.set(sessionId, metrics);
  return metrics;
}

function getPerformanceStats(sessionId) {
  const metrics = performanceCache.get(sessionId);
  if (!metrics || metrics.scores.length === 0) {
    return {
      averageScore: 0,
      technicalScore: 0,
      communicationScore: 0,
      problemSolvingScore: 0,
      currentStreak: 0,
      questionsAnswered: 0,
      perfectAnswers: 0,
    };
  }

  const avg = (arr) =>
    arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

  return {
    averageScore: Math.round(avg(metrics.scores) * 10) / 10,
    technicalScore: Math.round(avg(metrics.technicalScores) * 10) / 10,
    communicationScore: Math.round(avg(metrics.behavioralScores) * 10) / 10,
    problemSolvingScore: Math.round(avg(metrics.codingScores) * 10) / 10,
    currentStreak: metrics.streak,
    questionsAnswered: metrics.scores.length,
    perfectAnswers: metrics.perfectAnswers,
  };
}

// ============================================
// HELPER FUNCTIONS
// ============================================
async function sendAIMessage(target, data, io) {
  try {
    let audioBuffer = null;

    // Try to generate TTS audio (optional)
    try {
      if (data.message && data.message.length < 500) {
        audioBuffer = await withTimeout(
          textToSpeech(data.message),
          SPEECH_TIMEOUT_MS,
          "Speech generation timed out",
        );
      }
    } catch (error) {
      console.log("⚠️ TTS skipped:", error.message);
    }

    const payload = audioBuffer
      ? {
          ...data,
          audioBase64: audioBuffer.toString("base64"),
          hasAudio: true,
        }
      : {
          ...data,
          hasAudio: false,
          useFallbackTTS: true,
        };

    // Check if target is a socket or room ID
    if (typeof target === "string") {
      // It's a room ID
      io.to(target).emit("ai-message", payload);
    } else {
      // It's a socket object
      target.emit("ai-message", payload);
    }
  } catch (error) {
    console.error("❌ Error sending AI message:", error);
    const fallbackPayload = {
      ...data,
      hasAudio: false,
      useFallbackTTS: true,
    };
    if (typeof target === "string") {
      io.to(target).emit("ai-message", fallbackPayload);
    } else {
      target.emit("ai-message", fallbackPayload);
    }
  }
}

async function askNextQuestion(socket, session, interview, io) {
  try {
    const sessionData = activeSessions.get(session._id.toString());
    if (!sessionData) {
      console.error("Session data not found");
      return;
    }

    const questions = getInterviewQuestions(interview);
    const questionIndex = sessionData.questionsAsked;
    const nextQuestion = questions[questionIndex];
    if (!nextQuestion) {
      await completeInterview(socket, session, interview, io);
      return;
    }

    console.log(`❓ Asking question #${questionIndex + 1}...`);
    const nextCategory = nextQuestion.type || "technical";
    sessionData.categoryCounts[nextCategory] =
      (sessionData.categoryCounts[nextCategory] || 0) + 1;
    sessionData.questionsAsked++;
    activeSessions.set(session._id.toString(), sessionData);

    const questionMsg = nextQuestion.question;
    const requiresCode =
      nextQuestion.type === "coding" || nextQuestion.requiresCode === true;
    const timingPlan = computeQuestionTimingPlan({
      question: nextQuestion,
      questionIndex,
      interview,
      deliveredAt: new Date(),
    });
    const nextState = requiresCode
      ? LIFECYCLE_STATES.ANSWERING
      : LIFECYCLE_STATES.THINKING;

    session.currentQuestionState = timingPlan;
    session.lifecycleState = nextState;

    await sendAIMessage(
      socket,
      {
        type: "question",
        message: questionMsg,
        questionId: nextQuestion.questionId,
        questionType: nextCategory,
        questionIndex,
        requiresCode,
        isFollowUp: Boolean(nextQuestion.isFollowUp),
        parentQuestionId: nextQuestion.parentQuestionId || null,
        answerTimeLimitSeconds: timingPlan.answerDurationSeconds,
        thinkingDurationSeconds: timingPlan.thinkingDurationSeconds,
        questionTiming: timingPlan,
        codingChallenge: nextQuestion.codingChallenge || null,
        timestamp: new Date(),
      },
      io,
    );

    session.conversation.push({
      role: "assistant",
      content: questionMsg,
      type: "question",
      questionCategory: nextCategory,
      questionIndex,
      requiresCode,
      codingChallenge: nextQuestion.codingChallenge || null,
      timestamp: new Date(),
    });
    await session.save();

    socket.emit("interview-state", {
      status: "active",
      lifecycleState: nextState,
      deadlineAt: getInterviewDeadline(interview),
      serverTime: new Date(),
      currentQuestionState: timingPlan,
      policy: getTimerPolicy(interview.config),
    });

    await recordInterviewEvent({
      interviewId: interview._id,
      sessionId: session._id,
      userId: session.userId,
      eventType: "QUESTION_DELIVERED",
      toState: nextState,
      actor: "system",
      questionIndex,
      questionId: nextQuestion.questionId,
      metadata: {
        questionType: nextCategory,
        answerDeadlineAt: timingPlan.answerDeadlineAt,
      },
    });

    questionTimers.set(
      `${session._id}-${questionIndex}`,
      Date.now(),
    );

    console.log("✅ Question sent");
  } catch (error) {
    console.error("❌ Error asking question:", error);
    socket.emit("error", { message: "Failed to generate question" });
  }
}

function determineNextCategory(sessionData) {
  const { plan, categoryCounts } = sessionData;

  if (categoryCounts.technical < plan.technical) return "technical";
  if (categoryCounts.coding < plan.coding) return "coding";
  if (categoryCounts.behavioral < plan.behavioral) return "behavioral";

  return "technical";
}

async function completeInterview(
  socket,
  session,
  interview,
  io,
  { disconnectedOnly = false } = {},
) {
  let disconnectClaimed = false;
  try {
    const sessionId = session._id.toString();
    const saveInterviewCompletion = async () => {
      if (interview.status === "completed") return;
      interview.status = "completed";
      interview.endTime = new Date();
      interview.totalDuration = interview.startTime
        ? Math.max(
            0,
            Math.floor((interview.endTime - interview.startTime) / 1000),
          )
        : 0;
      await interview.save();
    };

    if (!disconnectedOnly) {
      await saveInterviewCompletion();
    }

    const completionFilter = disconnectedOnly
      ? {
          _id: session._id,
          sessionStatus: "active",
          disconnectExpiresAt: {
            $ne: null,
            $lte: new Date(),
          },
        }
      : {
          _id: session._id,
          sessionStatus: { $ne: "completed" },
        };
    const completionClaim = await InterviewSession.findOneAndUpdate(
      completionFilter,
      {
        $set: { sessionStatus: "completed" },
        $unset: { disconnectExpiresAt: 1 },
      },
      { new: true },
    );

    if (!completionClaim) {
      if (disconnectedOnly) return false;
      socket.emit("interview-ended", {
        sessionId: session._id,
        interviewId: interview._id,
      });
      return true;
    }

    session.sessionStatus = "completed";
    session.lifecycleState = LIFECYCLE_STATES.COMPLETED;
    if (disconnectedOnly) {
      disconnectClaimed = true;
      await saveInterviewCompletion();
    }

    // Generate canonical report via unified completion service (non-fatal if mocked in tests)
    try {
      await interviewCompletionService.finalizeInterview({
        interviewId: interview._id,
        userId: interview.userId,
        reason: disconnectedOnly ? "disconnected" : "completed",
      });
    } catch {
      // Fallback already persisted on Interview & InterviewSession above
    }

    // Calculate gamification rewards
    try {
      const xpBreakdown = calculateXP(interview, session);
      const { newBadges } = await checkAndAwardBadges(interview.userId);
      await updateUserStreak(interview.userId);

      socket.emit("gamification-update", {
        xpEarned: xpBreakdown.totalXP,
        xpBreakdown,
        newBadges,
      });
    } catch (error) {
      console.error("⚠️ Gamification error:", error);
    }

    // Cleanup
    activeSessions.delete(session._id.toString());
    performanceCache.delete(session._id.toString());
    clearQuestionTimers(session._id.toString());
    
    // Remove socket-to-session mapping
    for (const [socketId, sessionId] of socketToSession.entries()) {
      if (sessionId === session._id.toString()) {
        socketToSession.delete(socketId);
        break;
      }
    }

    setTimeout(() => {
      socket.emit("interview-ended", {
        sessionId: session._id,
        interviewId: interview._id,
      });
    }, 4000);

    console.log("✅ Interview completed successfully");
    return true;
  } catch (error) {
    console.error("❌ Error completing interview:", error);
    if (disconnectClaimed) {
      try {
        await InterviewSession.findOneAndUpdate(
          { _id: session._id, sessionStatus: "completed" },
          {
            $set: {
              sessionStatus: "active",
              disconnectExpiresAt: new Date(),
            },
          },
          { new: true },
        );
      } catch (rollbackError) {
        console.error(
          "Could not restore disconnected interview completion claim:",
          rollbackError,
        );
      }
    }
    socket.emit("error", { message: "Failed to complete interview" });
    return false;
  }
}

// ============================================
// MAIN SOCKET HANDLER
// ============================================
export default (io) => {
  if (process.env.NODE_ENV !== "test" && !deadlineSweepTimer) {
    const sweep = () => {
      finalizeExpiredInterviews().catch((error) => {
        console.error("Interview deadline sweep failed:", error.message);
      });
    };
    deadlineSweepTimer = setInterval(sweep, 60_000);
    deadlineSweepTimer.unref?.();
    setTimeout(sweep, 10_000).unref?.();
  }
  if (process.env.NODE_ENV !== "test" && !disconnectSweepTimer) {
    const sweepDisconnected = () => {
      finalizeDisconnectedInterviews().catch((error) => {
        console.error("Disconnected interview sweep failed:", error.message);
      });
    };
    sweepDisconnected();
    disconnectSweepTimer = setInterval(sweepDisconnected, 2_500);
    disconnectSweepTimer.unref?.();
  }

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) {
        return next(new Error("Authentication required"));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id)
        .select("+dateOfBirth ageVerifiedAt ageConfirmedAt")
        .lean();
      const age = user ? calculateAge(user.dateOfBirth) : null;
      if (
        !user ||
        (!user.ageConfirmedAt && !user.ageVerifiedAt) ||
        (user.dateOfBirth &&
          (age === null || age < getMinimumUserAge()))
      ) {
        return next(new Error("Age confirmation is required"));
      }

      socket.data.userId = user._id.toString();
      next();
    } catch (error) {
      console.error("Interview socket authentication failed:", error.message);
      next(new Error("Authentication failed"));
    }
  });

  io.on("connection", (socket) => {
    console.log("✅ Client connected:", socket.id);
    socket.join(`account:${socket.data.userId}`);

    // =====================================
    // JOIN ROOM
    // =====================================
    socket.on("join-room", async ({ roomId }) => {
      try {
        const interview = await Interview.findOne({
          _id: roomId,
          userId: socket.data.userId,
        }).select("_id");
        if (!interview) {
          socket.emit("error", { message: "Interview not found" });
          return;
        }

        socket.join(roomId);
        console.log(`✅ User ${socket.data.userId} joined interview room`);

        socket.emit("interview-ready", {
          roomId,
          message: "Interview room ready!",
        });
      } catch (error) {
        console.error("❌ Join room error:", error);
        socket.emit("error", { message: "Failed to join room" });
      }
    });

    // =====================================
    // START INTERVIEW - CANDIDATE READY
    // =====================================
    socket.on("candidate-ready", async ({ sessionId, interviewId }) => {
      try {
        console.log("🎬 Starting interview:", { sessionId, interviewId });

        const interview = await Interview.findOne({
          _id: interviewId,
          userId: socket.data.userId,
        });
        const session =
          await InterviewSession.findOne({
            _id: sessionId,
            userId: socket.data.userId,
            interviewId,
          }).populate("interviewId");

        if (!session || !interview) {
          socket.emit("error", { message: "Session or interview not found" });
          return;
        }

        const resumedSession = await InterviewSession.findOneAndUpdate(
          {
            _id: sessionId,
            userId: socket.data.userId,
            sessionStatus: "active",
          },
          { $unset: { disconnectExpiresAt: 1 } },
          { new: true },
        );
        if (!resumedSession) {
          await completeInterview(socket, session, interview, io);
          return;
        }

        const plan = getQuestionPlan(interview);
        const questions = getInterviewQuestions(interview);
        const deadlineAt = getInterviewDeadline(interview);
        const serverTime = new Date();
        const timeRemaining = Math.max(
          0,
          Math.ceil((deadlineAt.getTime() - serverTime.getTime()) / 1000),
        );
        const interviewExpired =
          timeRemaining <= 0 || interview.status !== "in-progress";
        socket.emit("interview-state", {
          status: interviewExpired ? "completed" : "active",
          lifecycleState: interviewExpired
            ? LIFECYCLE_STATES.EXPIRED
            : session.lifecycleState || LIFECYCLE_STATES.IN_PROGRESS,
          deadlineAt,
          serverTime,
          timeRemaining,
          currentQuestionState: session.currentQuestionState || null,
          policy: getTimerPolicy(interview.config),
          interruptionPolicy:
            interview.config?.mode === "assessment" ? "assessment" : "practice",
        });
        if (interviewExpired) {
          await completeInterview(socket, session, interview, io);
          return;
        }

        const evaluations = session.questionEvaluations || [];
        if (plan.totalQuestions === 0) {
          socket.emit("error", {
            message: "This interview has no selected questions. Please restart it.",
          });
          return;
        }
        const questionMessages = (session.conversation || []).filter(
          (message) => message.type === "question",
        );
        const categoryCounts = {
          technical: evaluations.filter((item) => item.category === "technical").length,
          behavioral: evaluations.filter((item) => item.category === "behavioral").length,
          coding: evaluations.filter((item) => item.category === "coding").length,
          "system-design": evaluations.filter(
            (item) => item.category === "system-design",
          ).length,
        };
        const scores = evaluations.map((item) => item.score || 0);
        performanceCache.set(sessionId, {
          scores,
          technicalScores: evaluations
            .filter((item) => item.category === "technical")
            .map((item) => item.score || 0),
          behavioralScores: evaluations
            .filter((item) => item.category === "behavioral")
            .map((item) => item.score || 0),
          codingScores: evaluations
            .filter((item) => item.category === "coding")
            .map((item) => item.score || 0),
          perfectAnswers: scores.filter((score) => score === 10).length,
          streak: scores.slice().reverse().every((score) => score >= 7)
            ? scores.length
            : scores
                .slice()
                .reverse()
                .findIndex((score) => score < 7),
        });
        const pendingQuestion =
          questionMessages.length > evaluations.length
            ? questionMessages[questionMessages.length - 1]
            : null;
        const pendingCategory = pendingQuestion?.questionCategory;

        if (pendingQuestion && pendingCategory && categoryCounts[pendingCategory] !== undefined) {
          categoryCounts[pendingCategory] += 1;
        }

        activeSessions.set(sessionId, {
          plan,
          questionsAsked: questionMessages.length,
          categoryCounts,
        });
        
        // Track socket to session mapping for cleanup
        socketToSession.set(socket.id, sessionId);

        if (evaluations.length >= plan.totalQuestions) {
          await completeInterview(socket, session, interview, io);
          return;
        }

        if (pendingQuestion) {
          const questionIndex =
            pendingQuestion.questionIndex ?? evaluations.length;
          const questionCategory =
            pendingCategory ||
            determineNextCategory(activeSessions.get(sessionId));

          const pendingTiming =
            session.currentQuestionState?.questionIndex === questionIndex
              ? session.currentQuestionState
              : computeQuestionTimingPlan({
                  question: questions[questionIndex],
                  questionIndex,
                  interview,
                  deliveredAt: pendingQuestion.timestamp || new Date(),
                });

          socket.emit("ai-message", {
            type: "question",
            message: pendingQuestion.content,
            questionId: questions[questionIndex]?.questionId,
            questionType: questionCategory,
            questionIndex,
            requiresCode: questionCategory === "coding",
            answerTimeLimitSeconds:
              pendingTiming.answerDurationSeconds ||
              Number(questions[questionIndex]?.metadata?.timeLimit) ||
              120,
            thinkingDurationSeconds: pendingTiming.thinkingDurationSeconds || 0,
            questionTiming: pendingTiming,
            codingChallenge:
              questions[questionIndex]?.codingChallenge || null,
          });
          questionTimers.set(`${sessionId}-${questionIndex}`, Date.now());
          return;
        }

        await askNextQuestion(socket, session, interview, io);
      } catch (error) {
        console.error("❌ Candidate ready error:", error);
        socket.emit("error", { message: "Failed to start interview" });
      }
    });

    // =====================================
    // SERVER-AUTHORITATIVE ANSWER PHASE START
    // =====================================
    socket.on(
      "answer-phase-started",
      async ({ sessionId, interviewId, questionIndex }, acknowledge) => {
        try {
          const session = await InterviewSession.findOne({
            _id: sessionId,
            userId: socket.data.userId,
            interviewId,
          }).populate("interviewId");
          if (!session || session.sessionStatus !== "active") {
            acknowledge?.({ success: false, message: "Session not active" });
            return;
          }

          if (
            session.currentQuestionState &&
            session.currentQuestionState.questionIndex === questionIndex
          ) {
            const updatedTiming = startAnswerWindow({
              currentQuestionState: session.currentQuestionState,
              interview: session.interviewId,
              startedAt: new Date(),
            });
            session.currentQuestionState = updatedTiming;
            session.lifecycleState = LIFECYCLE_STATES.ANSWERING;
            await session.save();

            socket.emit("interview-state", {
              status: "active",
              lifecycleState: LIFECYCLE_STATES.ANSWERING,
              deadlineAt: getInterviewDeadline(session.interviewId),
              serverTime: new Date(),
              currentQuestionState: updatedTiming,
              policy: getTimerPolicy(session.interviewId?.config),
            });

            await recordInterviewEvent({
              interviewId,
              sessionId,
              userId: socket.data.userId,
              eventType: "ANSWER_PHASE_STARTED",
              fromState: LIFECYCLE_STATES.THINKING,
              toState: LIFECYCLE_STATES.ANSWERING,
              actor: "candidate",
              questionIndex,
              questionId: updatedTiming.questionId,
              metadata: {
                answerStartedAt: updatedTiming.answerStartedAt,
                answerDeadlineAt: updatedTiming.answerDeadlineAt,
              },
            });

            acknowledge?.({ success: true, currentQuestionState: updatedTiming });
            return;
          }
          acknowledge?.({ success: false, message: "Question mismatch" });
        } catch (error) {
          acknowledge?.({ success: false, message: error.message });
        }
      },
    );

    // =====================================
    // TRANSPARENT INTERRUPTION TRACKING
    // =====================================
    socket.on(
      "interruption-event",
      async (
        { sessionId, interviewId, eventType, details = {} },
        acknowledge,
      ) => {
        try {
          const allowedEvents = new Set([
            "fullscreen_exit",
            "fullscreen_restored",
            "tab_hidden",
            "tab_visible",
            "window_blur",
            "window_focus",
            "network_offline",
            "network_online",
          ]);
          if (!allowedEvents.has(eventType)) {
            acknowledge?.({ success: false, message: "Invalid event type" });
            return;
          }

          const session = await InterviewSession.findOne({
            _id: sessionId,
            userId: socket.data.userId,
            interviewId,
          }).populate("interviewId");
          if (!session || session.sessionStatus !== "active") {
            acknowledge?.({ success: false });
            return;
          }

          const isNegative = [
            "fullscreen_exit",
            "tab_hidden",
            "window_blur",
            "network_offline",
          ].includes(eventType);

          if (isNegative) {
            session.interruptionCount = (session.interruptionCount || 0) + 1;
            await session.save();
          }

          await recordInterviewEvent({
            interviewId,
            sessionId,
            userId: socket.data.userId,
            eventType: `INTERRUPTION_${eventType.toUpperCase()}`,
            actor: "candidate",
            metadata: {
              ...details,
              interruptionCount: session.interruptionCount || 0,
              mode: session.interviewId?.config?.mode || "practice",
            },
          });

          acknowledge?.({
            success: true,
            interruptionCount: session.interruptionCount || 0,
            policy: session.interviewId?.config?.mode || "practice",
          });
        } catch (error) {
          acknowledge?.({ success: false, message: error.message });
        }
      },
    );

    // =====================================
    // ANSWER SUBMISSION
    // =====================================
    socket.on(
      "candidate-answer",
      async (
        { sessionId, interviewId, answer, questionIndex, idempotencyKey },
        acknowledge,
      ) => {
        let submissionClaimed = false;
        const submissionKey =
          typeof idempotencyKey === "string" && idempotencyKey.length <= 128
            ? idempotencyKey
            : `${socket.id}:${questionIndex}:${Date.now()}`;
        try {
          console.log("💬 Processing answer for question", questionIndex);

          let session =
            await InterviewSession.findOne({
              _id: sessionId,
              userId: socket.data.userId,
              interviewId,
            }).populate("interviewId");
          if (!session) {
            socket.emit("error", { message: "Session not found" });
            acknowledge?.({ success: false, message: "Session not found" });
            return;
          }

          if (
            session.sessionStatus !== "active" ||
            session.interviewId.status !== "in-progress"
          ) {
            acknowledge?.({
              success: false,
              message: "This interview is no longer accepting answers.",
            });
            return;
          }

          const timingValidation = validateSubmissionTiming({
            session,
            interview: session.interviewId,
            submittedAt: new Date(),
          });
          if (!timingValidation.allowed) {
            if (timingValidation.expiredOverall) {
              await completeInterview(
                socket,
                session,
                session.interviewId,
                io,
              );
            }
            acknowledge?.({
              success: false,
              expired: true,
              message: timingValidation.reason,
            });
            return;
          }

          if (typeof answer !== "string" || !answer.trim()) {
            acknowledge?.({ success: false, message: "Answer cannot be empty." });
            return;
          }

          if (!Number.isInteger(questionIndex)) {
            acknowledge?.({
              success: false,
              message: "The submitted answer does not match an interview question.",
            });
            return;
          }

          const evaluations = session.questionEvaluations || [];
          if (
            evaluations.some(
              (evaluation) => evaluation.questionNumber === questionIndex + 1,
            )
          ) {
            acknowledge?.({ success: true, duplicate: true });
            return;
          }

          const questions = getInterviewQuestions(session.interviewId);
          const sourceQuestion = questions[questionIndex];
          const askedQuestions = (session.conversation || []).filter(
            (message) => message.type === "question",
          );
          if (
            !Number.isInteger(questionIndex) ||
            !sourceQuestion ||
            questionIndex !== askedQuestions.length - 1
          ) {
            acknowledge?.({
              success: false,
              message: "The submitted answer does not match an interview question.",
            });
            return;
          }

          const claim = await claimQuestionSubmission(
            sessionId,
            socket.data.userId,
            questionIndex,
            submissionKey,
          );
          if (!claim.claimed) {
            acknowledge?.({
              success: Boolean(claim.completed),
              duplicate: true,
              message: claim.processing
                ? "This answer is already being evaluated."
                : "This question has already been submitted.",
            });
            return;
          }
          submissionClaimed = true;
          session = claim.session;
          await session.populate("interviewId");

          socket.emit("ai-status", {
            status: "processing",
            message: "Analyzing your response...",
          });

          const questionTimer = questionTimers.get(
            `${sessionId}-${questionIndex}`,
          );
          questionTimers.delete(`${sessionId}-${questionIndex}`);
          const timeTaken =
            timingValidation.actualAnswerDurationSeconds ||
            (questionTimer
              ? Math.floor((Date.now() - questionTimer) / 1000)
              : 0);

          // Persist submission BEFORE AI evaluation so temporary AI failures never lose the answer
          let persistedSubmission = null;
          try {
            persistedSubmission = await AnswerSubmission.findOneAndUpdate(
              { sessionId, questionIndex },
              {
                $setOnInsert: {
                  interviewId: session.interviewId._id || interviewId,
                  sessionId,
                  userId: socket.data.userId,
                  questionId: sourceQuestion.questionId,
                  questionIndex,
                  idempotencyKey: submissionKey,
                  answerType: "voice",
                  answerText: answer.trim(),
                  deliveredAt: session.currentQuestionState?.deliveredAt || null,
                  thinkingEndsAt:
                    session.currentQuestionState?.thinkingEndsAt || null,
                  answerStartedAt:
                    session.currentQuestionState?.answerStartedAt || null,
                  answerDeadlineAt:
                    session.currentQuestionState?.answerDeadlineAt || null,
                  submittedAt: new Date(),
                  actualAnswerDurationSeconds: timeTaken,
                  lateSubmission: Boolean(timingValidation.lateSubmission),
                  evaluationStatus: "processing",
                  evaluationAttempts: 1,
                },
              },
              { upsert: true, new: true },
            );
          } catch {
            persistedSubmission = null;
          }

          session.lifecycleState = LIFECYCLE_STATES.EVALUATING;

          const details = getInterviewDetails(session.interviewId);
          const evaluation = await answerEvaluator.evaluateAnswer(
            sourceQuestion,
            answer.trim(),
            {
              role: details.role,
              difficulty: details.difficulty,
              domain: session.interviewId.config?.domain,
              specialization: session.interviewId.config?.subDomain,
            },
          );

          try {
            if (persistedSubmission?._id) {
              const evalDoc = await AnswerEvaluation.findOneAndUpdate(
                { submissionId: persistedSubmission._id },
                {
                  $set: {
                    submissionId: persistedSubmission._id,
                    interviewId: session.interviewId._id || interviewId,
                    sessionId,
                    userId: socket.data.userId,
                    questionId: sourceQuestion.questionId,
                    questionIndex,
                    questionType: sourceQuestion.type || "technical",
                    rubricVersion: evaluation.rubricVersion || "v2.0",
                    modelName: evaluation.modelName || "llama-3.3-70b-versatile",
                    promptVersion: evaluation.promptVersion || "v2.0",
                    overallScore: evaluation.overallScore,
                    weightedScore:
                      evaluation.weightedScore || evaluation.overallScore,
                    rubricScores: evaluation.rubricScores || {},
                    categoryScores: evaluation.categoryScores || {},
                    strengths: evaluation.strengths || [],
                    weaknesses: evaluation.weaknesses || [],
                    missingConcepts: evaluation.missingConcepts || [],
                    improvementSuggestions:
                      evaluation.improvementSuggestions || [],
                    evidence: evaluation.evidence || [],
                    feedback: evaluation.feedback,
                    isComplete: evaluation.isComplete !== false,
                    needsFollowUp: Boolean(evaluation.needsFollowUp),
                    suggestedFollowUp: evaluation.recommendedFollowUp || null,
                    confidence: evaluation.confidence ?? 0.75,
                    status: "completed",
                    rawModelResponse: evaluation.rawModelResponse || null,
                    latencyMs: evaluation.latencyMs || 0,
                    evaluatedAt: new Date(),
                  },
                },
                { upsert: true, new: true },
              );
              await AnswerSubmission.findByIdAndUpdate(persistedSubmission._id, {
                $set: {
                  evaluationStatus: "completed",
                  evaluationId: evalDoc._id,
                },
              });
            }
          } catch {
            // Non-fatal if new evaluation collections are unmocked in unit tests
          }
          const scoreOutOfTen = Math.max(
            0,
            Math.min(10, Math.round((evaluation.overallScore || 0) / 10)),
          );
          const questionCategory = sourceQuestion.type || "technical";

          const questionEval = {
            questionNumber: questionIndex + 1,
            question: sourceQuestion.question,
            userAnswer: answer.trim(),
            score: scoreOutOfTen,
            feedback: evaluation.feedback,
            category: questionCategory,
            difficulty: details.difficulty,
            strengths: evaluation.strengths || [],
            improvements: evaluation.improvements || [],
            categoryScores: evaluation.categoryScores || {},
            missingPoints: evaluation.missingPoints || [],
            needsFollowUp: evaluation.needsFollowUp || false,
            recommendedFollowUp: evaluation.recommendedFollowUp || "",
            timeSpent: timeTaken,
            timestamp: new Date(),
          };

          session.conversation.push({
            role: "user",
            content: answer.trim(),
            type: "answer",
            timestamp: new Date(),
          });
          session.questionEvaluations.push(questionEval);
          if (!session.stats) session.stats = {};
          session.stats.questionsAnswered = session.questionEvaluations.length;
          session.stats.totalTimeSpent =
            (session.stats.totalTimeSpent || 0) + timeTaken;
          session.stats.averageResponseTime = Math.round(
            session.stats.totalTimeSpent / session.stats.questionsAnswered,
          );

          const sourceRound = (session.interviewId.rounds || []).find((round) =>
            round.questions?.some(
              (candidateQuestion) =>
                candidateQuestion.questionId === sourceQuestion.questionId,
            ),
          );
          const alreadySaved = sourceRound?.answers?.some(
            (savedAnswer) => savedAnswer.questionId === sourceQuestion.questionId,
          );
          if (sourceRound && !alreadySaved) {
            if (!session.interviewId.performance) {
              session.interviewId.performance = {};
            }
            if (!session.interviewId.performance.categoryScores) {
              session.interviewId.performance.categoryScores = {};
            }
            sourceRound.answers.push({
              questionId: sourceQuestion.questionId,
              answer: answer.trim(),
              timeTaken,
              hintsUsed: 0,
              skipped: false,
              evaluation: {
                score: evaluation.overallScore || 0,
                feedback: evaluation.feedback || "",
                strengths: evaluation.strengths || [],
                improvements: evaluation.improvements || [],
                technicalAccuracy:
                  evaluation.categoryScores?.accuracy || 0,
                clarity: evaluation.categoryScores?.clarity || 0,
                completeness:
                  evaluation.categoryScores?.completeness || 0,
                categoryScores: evaluation.categoryScores || {},
                isComplete: evaluation.isComplete !== false,
                missingPoints: evaluation.missingPoints || [],
                needsFollowUp: evaluation.needsFollowUp || false,
                weightedScore: evaluation.weightedScore || 0,
                metadata: evaluation.metadata || {},
              },
              timestamp: new Date(),
            });
            const savedAnswers = sourceRound.answers.filter(
              (savedAnswer) => !savedAnswer.skipped && savedAnswer.evaluation,
            );
            const averageScore =
              savedAnswers.reduce(
                (sum, savedAnswer) =>
                  sum + (savedAnswer.evaluation.score || 0),
                0,
              ) / savedAnswers.length;
            session.interviewId.performance.overallScore =
              Math.round(averageScore);
            session.interviewId.performance.questionsAnswered =
              savedAnswers.length;
            session.interviewId.performance.categoryScores.technical =
              Math.round(averageScore);
            session.interviewId.performance.categoryScores.communication =
              Math.round(
                savedAnswers.reduce(
                  (sum, savedAnswer) =>
                    sum +
                    (savedAnswer.evaluation.categoryScores?.clarity || 0),
                  0,
                ) / savedAnswers.length,
              );
            session.interviewId.performance.categoryScores.problemSolving =
              Math.round(
                savedAnswers.reduce(
                  (sum, savedAnswer) =>
                    sum +
                    (savedAnswer.evaluation.categoryScores?.completeness || 0),
                  0,
                ) / savedAnswers.length,
              );
            await session.interviewId.save();
          }

          const lock = session.submissionLocks?.find(
            (item) =>
              item.questionIndex === questionIndex &&
              item.idempotencyKey === submissionKey,
          );
          if (lock) lock.status = "completed";
          await session.save();
          submissionClaimed = false;
          updatePerformanceMetrics(sessionId, {
            score: scoreOutOfTen,
            category: questionCategory,
          });
          await addAdaptiveFollowUp(
            session,
            sourceQuestion,
            evaluation,
          );
          acknowledge?.({ success: true });
          socket.emit("performance-update", getPerformanceStats(sessionId));

          const sessionKey = session._id.toString();
          let sessionData =
            activeSessions.get(sessionKey) || activeSessions.get(sessionId);
          if (!sessionData) {
            const plan = getQuestionPlan(session.interviewId);
            const askedQuestions = (session.conversation || []).filter(
              (message) => message.type === "question",
            );
            sessionData = {
              plan,
              questionsAsked: askedQuestions.length,
              categoryCounts: {
                technical: evaluations.filter(
                  (item) => item.category === "technical",
                ).length,
                behavioral: evaluations.filter(
                  (item) => item.category === "behavioral",
                ).length,
                coding: evaluations.filter(
                  (item) => item.category === "coding",
                ).length,
                "system-design": evaluations.filter(
                  (item) => item.category === "system-design",
                ).length,
              },
            };
          }

          const plan = getQuestionPlan(session.interviewId);
          sessionData.plan = plan;
          sessionData.questionsAsked = Math.max(
            sessionData.questionsAsked,
            (session.conversation || []).filter(
              (message) => message.type === "question",
            ).length,
          );
          activeSessions.set(sessionKey, sessionData);

          if ((session.questionEvaluations || []).length < plan.totalQuestions) {
            await askNextQuestion(socket, session, session.interviewId, io);
          } else {
            await completeInterview(
              socket,
              session,
              session.interviewId,
              io,
            );
          }
        } catch (error) {
          if (submissionClaimed) {
            await releaseQuestionSubmission(
              sessionId,
              socket.data.userId,
              questionIndex,
              submissionKey,
            );
          }
          console.error("❌ Answer processing error:", error);
          acknowledge?.({
            success: false,
            message: "Failed to process answer",
          });
          socket.emit("error", {
            message: "Failed to process answer",
            details: error.message,
          });
        }
      },
    );

    socket.on(
      "run-code",
      async ({ sessionId, interviewId, questionIndex, code, language }, acknowledge) => {
        try {
          const session = await InterviewSession.findOne({
            _id: sessionId,
            userId: socket.data.userId,
            interviewId,
          }).populate("interviewId");
          if (!session) {
            acknowledge?.({ success: false, message: "Session not found" });
            return;
          }

          const questions = getInterviewQuestions(session.interviewId);
          const question = questions[questionIndex];
          const askedQuestions = (session.conversation || []).filter(
            (message) => message.type === "question",
          );
          if (
            !Number.isInteger(questionIndex) ||
            !question ||
            question.type !== "coding" ||
            questionIndex !== askedQuestions.length - 1
          ) {
            acknowledge?.({
              success: false,
              message: "The code does not match the active coding question.",
            });
            return;
          }

          if (
            session.sessionStatus !== "active" ||
            session.interviewId.status !== "in-progress" ||
            Date.now() >= getInterviewDeadline(session.interviewId).getTime()
          ) {
            acknowledge?.({
              success: false,
              message: "This interview is no longer accepting code.",
            });
            return;
          }

          assertCodeRunRateLimit(socket.data.userId);
          const execution = await executeQuestionCode({
            question,
            code,
            language,
          });
          if (!session.codeSubmissions) session.codeSubmissions = [];
          session.codeSubmissions.push({
            questionId: question.questionId,
            question: question.question,
            code,
            language,
            executionStatus: execution.executionStatus,
            stdout: execution.stdout,
            stderr: execution.stderr,
            testsPassed: execution.testsPassed,
            totalTests: execution.totalTests,
          });
          await session.save();

          try {
            await CodingExecution.create({
              interviewId: session.interviewId._id || interviewId,
              sessionId,
              userId: socket.data.userId,
              questionId: question.questionId,
              questionIndex,
              mode: "run",
              language,
              code,
              executionStatus: execution.executionStatus,
              stdout: execution.stdout || "",
              stderr: execution.stderr || "",
              testsPassed: execution.testsPassed,
              totalTests: execution.totalTests || 0,
              results: execution.results || [],
            });
          } catch {
            // Non-fatal if unmocked in unit tests
          }

          acknowledge?.({
            success: true,
            data: execution,
          });
        } catch (error) {
          console.error("Code execution failed:", error.message);
          acknowledge?.({
            success: false,
            message:
              error instanceof CodeExecutionUnavailableError
                ? error.message
                : error.message || "Code execution failed.",
          });
        }
      },
    );

    // =====================================
    // CODE SUBMISSION
    // =====================================
    socket.on(
      "submit-code",
      async (
        {
          sessionId,
          interviewId,
          questionIndex,
          code,
          language,
          idempotencyKey,
        },
        acknowledge,
      ) => {
        let submissionClaimed = false;
        const submissionKey =
          typeof idempotencyKey === "string" && idempotencyKey.length <= 128
            ? idempotencyKey
            : `${socket.id}:${questionIndex}:${Date.now()}`;
        try {
          console.log("💻 Code submission received");

          let session =
            await InterviewSession.findOne({
              _id: sessionId,
              userId: socket.data.userId,
              interviewId,
            }).populate("interviewId");
          if (!session) {
            socket.emit("error", { message: "Session not found" });
            acknowledge?.({ success: false, message: "Session not found" });
            return;
          }

          if (
            session.sessionStatus !== "active" ||
            session.interviewId.status !== "in-progress"
          ) {
            acknowledge?.({
              success: false,
              message: "This interview is no longer accepting code.",
            });
            return;
          }
          const timingValidation = validateSubmissionTiming({
            session,
            interview: session.interviewId,
            submittedAt: new Date(),
          });
          if (!timingValidation.allowed) {
            if (timingValidation.expiredOverall) {
              await completeInterview(
                socket,
                session,
                session.interviewId,
                io,
              );
            }
            acknowledge?.({
              success: false,
              expired: true,
              message: timingValidation.reason,
            });
            return;
          }

          const questions = getInterviewQuestions(session.interviewId);
          const sourceQuestion = questions[questionIndex];
          const askedQuestions = (session.conversation || []).filter(
            (message) => message.type === "question",
          );
          if (
            !Number.isInteger(questionIndex) ||
            !sourceQuestion ||
            sourceQuestion.type !== "coding" ||
            questionIndex !== askedQuestions.length - 1
          ) {
            acknowledge?.({
              success: false,
              message: "The submitted code does not match the active coding question.",
            });
            return;
          }

          assertCodeRunRateLimit(socket.data.userId);
          const claim = await claimQuestionSubmission(
            sessionId,
            socket.data.userId,
            questionIndex,
            submissionKey,
          );
          if (!claim.claimed) {
            acknowledge?.({
              success: Boolean(claim.completed),
              duplicate: true,
              message: claim.processing
                ? "This code is already being evaluated."
                : "This question has already been submitted.",
            });
            return;
          }
          submissionClaimed = true;
          session = claim.session;
          await session.populate("interviewId");

          socket.emit("ai-status", {
            status: "processing",
            message: "Reviewing your code...",
          });

          const details = getInterviewDetails(session.interviewId);
          const questionTimerKey = `${sessionId}-${questionIndex}`;
          const questionTimer = questionTimers.get(questionTimerKey);
          questionTimers.delete(questionTimerKey);
          const timeSpent = questionTimer
            ? Math.floor((Date.now() - questionTimer) / 1000)
            : 0;

          const execution = await executeQuestionCode({
            question: sourceQuestion,
            code,
            language,
            includeHidden: true,
          });
          const evaluation = await answerEvaluator.evaluateAnswer(
            sourceQuestion,
            `Candidate code (${language}):\n${code}\n\nExecution status: ${execution.executionStatus}\nAutomated tests passed: ${execution.testsPassed ?? "not configured"} of ${execution.totalTests}`,
            {
              role: details.role,
              difficulty: details.difficulty,
              domain: session.interviewId.config?.domain,
              specialization: session.interviewId.config?.subDomain,
              executionStatus: execution.executionStatus,
              testsPassed: execution.testsPassed,
              totalTests: execution.totalTests,
            },
          );
          const qualitativeScore = Math.max(
            0,
            Math.min(100, Number(evaluation.overallScore) || 0),
          );
          const combinedScore =
            execution.totalTests > 0
              ? Math.round(
                  (execution.testsPassed / execution.totalTests) * 70 +
                    qualitativeScore * 0.3,
                )
              : qualitativeScore;
          const scoreOutOfTen = Math.round(combinedScore / 10);

          const questionEval = {
            questionNumber: questionIndex + 1,
            question: sourceQuestion.question,
            userAnswer: `Code in ${language}`,
            score: scoreOutOfTen,
            feedback: `${evaluation.feedback} Automated tests: ${execution.testsPassed ?? "not configured"} of ${execution.totalTests} passed.`,
            category: "coding",
            difficulty: details.difficulty,
            codeSubmitted: code,
            timeSpent,
            strengths: evaluation.strengths || [],
            improvements: evaluation.improvements || [],
            categoryScores: evaluation.categoryScores || {},
            missingPoints: evaluation.missingPoints || [],
            needsFollowUp: evaluation.needsFollowUp || false,
            recommendedFollowUp: evaluation.recommendedFollowUp || "",
            timestamp: new Date(),
          };
          session.questionEvaluations.push(questionEval);
          session.conversation.push({
            role: "user",
            content: `Code submitted in ${language}`,
            type: "answer",
            timestamp: new Date(),
          });
          if (!session.codeSubmissions) session.codeSubmissions = [];
          session.codeSubmissions.push({
            questionId: sourceQuestion.questionId,
            question: sourceQuestion.question,
            code,
            language,
            executionStatus: execution.executionStatus,
            stdout: execution.stdout,
            stderr: execution.stderr,
            testsPassed: execution.testsPassed,
            totalTests: execution.totalTests,
            score: combinedScore,
            feedback: evaluation.feedback,
          });
          if (!session.stats) session.stats = {};
          session.stats.questionsAnswered = session.questionEvaluations.length;
          session.stats.totalTimeSpent =
            (session.stats.totalTimeSpent || 0) + timeSpent;
          session.stats.averageResponseTime = Math.round(
            session.stats.totalTimeSpent / session.stats.questionsAnswered,
          );
          const lock = session.submissionLocks?.find(
            (item) =>
              item.questionIndex === questionIndex &&
              item.idempotencyKey === submissionKey,
          );
          if (lock) lock.status = "completed";
          await session.save();
          submissionClaimed = false;

          const sourceRound = (session.interviewId.rounds || []).find((round) =>
            round.questions?.some(
              (candidateQuestion) =>
                candidateQuestion.questionId === sourceQuestion.questionId,
            ),
          );
          if (sourceRound) {
            sourceRound.answers.push({
              questionId: sourceQuestion.questionId,
              answer: `Code in ${language}`,
              timeTaken: timeSpent,
              hintsUsed: 0,
              skipped: false,
              evaluation: {
                score: combinedScore,
                feedback: questionEval.feedback,
                strengths: questionEval.strengths,
                improvements: questionEval.improvements,
                categoryScores: evaluation.categoryScores || {},
                isComplete: evaluation.isComplete !== false,
                missingPoints: evaluation.missingPoints || [],
                needsFollowUp: evaluation.needsFollowUp || false,
                weightedScore: combinedScore,
              },
              timestamp: new Date(),
            });
            const completedAnswers = sourceRound.answers.filter(
              (item) => !item.skipped && item.evaluation,
            );
            session.interviewId.performance.questionsAnswered =
              (session.interviewId.performance.questionsAnswered || 0) + 1;
            session.interviewId.performance.overallScore = Math.round(
              completedAnswers.reduce(
                (sum, item) => sum + (item.evaluation.score || 0),
                0,
              ) / completedAnswers.length,
            );
            await session.interviewId.save();
          }
          acknowledge?.({ success: true });

          updatePerformanceMetrics(sessionId, {
            score: scoreOutOfTen,
            category: "coding",
          });

          socket.emit("performance-update", getPerformanceStats(sessionId));

          const sessionData = activeSessions.get(sessionId);
          const shouldContinue =
            sessionData &&
            sessionData.questionsAsked < sessionData.plan.totalQuestions;

          setTimeout(async () => {
            if (shouldContinue) {
              await askNextQuestion(socket, session, session.interviewId, io);
            } else {
              await completeInterview(
                socket,
                session,
                session.interviewId,
                io,
              );
            }
          }, 800);
        } catch (error) {
          if (submissionClaimed) {
            await releaseQuestionSubmission(
              sessionId,
              socket.data.userId,
              questionIndex,
              submissionKey,
            );
          }
          console.error("❌ Code submission error:", error);
          acknowledge?.({
            success: false,
            message:
              error instanceof CodeExecutionUnavailableError
                ? error.message
                : error.message || "Failed to process code",
          });
          socket.emit("error", { message: "Failed to process code" });
        }
      },
    );

    // =====================================
    // END INTERVIEW
    // =====================================
    socket.on("end-interview", async ({ sessionId, interviewId }, acknowledge) => {
      try {
        const session = await InterviewSession.findOne({
          _id: sessionId,
          userId: socket.data.userId,
        });
        const interview = await Interview.findOne({
          _id: interviewId,
          userId: socket.data.userId,
        });

        if (!session || !interview) {
          socket.emit("error", { message: "Session or interview not found" });
          acknowledge?.({
            success: false,
            message: "Session or interview not found",
          });
          return;
        }

        const completed = await completeInterview(socket, session, interview, io);
        acknowledge?.({
          success: completed,
          message: completed ? undefined : "Failed to complete interview",
        });
      } catch (error) {
        console.error("❌ End interview error:", error);
        acknowledge?.({ success: false, message: "Failed to end interview" });
        socket.emit("error", { message: "Failed to end interview" });
      }
    });

    // =====================================
    // DISCONNECT
    // =====================================
    socket.on("disconnect", async () => {
      console.log("❌ Client disconnected:", socket.id);
      
      // Find and clean up session associated with this socket
      const sessionId = socketToSession.get(socket.id);
      
      if (sessionId) {
        try {
          await InterviewSession.findOneAndUpdate(
            { _id: sessionId, sessionStatus: "active" },
            {
              $set: {
                disconnectExpiresAt: new Date(
                  Date.now() + DISCONNECT_COMPLETION_GRACE_MS,
                ),
              },
            },
            { new: true },
          );
        } catch (error) {
          console.error("Could not save interview disconnect deadline:", error);
        }

        // Clear any pending timers
        clearQuestionTimers(sessionId);
        
        // Remove session data from memory
        activeSessions.delete(sessionId);
        performanceCache.delete(sessionId);
        socketToSession.delete(socket.id);
        
        console.log(`✅ Cleaned up session ${sessionId} for disconnected client`);
      }
    });
  });
};
