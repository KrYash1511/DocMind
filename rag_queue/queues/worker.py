from docmind.workers.tasks import answer_chat


def process_query(query: str):
    return answer_chat(query)
