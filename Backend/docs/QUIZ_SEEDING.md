# Quiz question bank

Quiz categories and questions are loaded from MongoDB by the public
`GET /api/quiz/categories` endpoint. Add or edit seed records in
`Backend/data/quizQuestions.seed.json`, then run this command from the
`Backend` directory:

```powershell
npm run seed:quiz-questions
```

Set `MONGODB_URL` or `MONGODB_URI` in `Backend/.env` before seeding. The seeder
validates question options and correct answers, inserts by unique `questionId`,
and preserves existing matching IDs without deleting or overwriting records.
New questions need a unique `questionId`, a category ID and display metadata,
at least two answer options, and a `correctAnswer` matching one of the options.
