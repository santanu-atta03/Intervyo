import React, { useEffect, useState } from "react";
import QuizSelection from '../components/Quiz/QuizSelection';
import QuizGame from '../components/Quiz/QuizGame';
import { Helmet } from 'react-helmet-async';
import { IntervyoLoader } from "../components/Loader/Loader";
import { BASE_URL } from "../services/apis.js";

const QuizPage = () => {
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [retryKey, setRetryKey] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        const fetchCategories = async () => {
            setLoading(true);
            setError("");
            try {
                const response = await fetch(`${BASE_URL}/quiz/categories`, {
                    signal: controller.signal,
                });
                const payload = await response.json();
                if (!response.ok || !payload.success || !Array.isArray(payload.data)) {
                    throw new Error(payload.message || "Unable to load quiz questions.");
                }
                setCategories(payload.data);
            } catch (fetchError) {
                if (fetchError.name !== "AbortError") {
                    setError(fetchError.message || "Unable to load quiz questions.");
                }
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        };
        fetchCategories();
        return () => controller.abort();
    }, [retryKey]);

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pt-20">
            <Helmet>
                <title>Interview Quiz | Intervyo</title>
                <meta name="description" content="Warm up for your interview with interactive quizzes." />
            </Helmet>

            {loading ? (
                <div className="flex min-h-[50vh] items-center justify-center">
                    <IntervyoLoader label="Loading quiz questions" />
                </div>
            ) : error ? (
                <div className="mx-auto flex min-h-[50vh] max-w-xl flex-col items-center justify-center gap-4 px-6 text-center">
                    <p role="alert" className="text-red-600 dark:text-red-400">{error}</p>
                    <button
                        type="button"
                        onClick={() => setRetryKey((current) => current + 1)}
                        className="rounded-lg bg-black px-5 py-3 text-white dark:bg-white dark:text-black"
                    >
                        Try again
                    </button>
                </div>
            ) : selectedCategory ? (
                <QuizGame
                    categoryId={selectedCategory}
                    categories={categories}
                    onBack={() => setSelectedCategory(null)}
                />
            ) : (
                <QuizSelection
                    categories={categories}
                    onSelectCategory={setSelectedCategory}
                />
            )}
        </div>
    );
};

export default QuizPage;
