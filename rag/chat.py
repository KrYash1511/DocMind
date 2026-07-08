from docmind.services.rag import answer_question


if __name__ == "__main__":
    user_query = input("Ask something about your indexed PDFs: ")
    print(answer_question(user_query).model_dump_json(indent=2))
