
async def search(q: str):
    es_query = {
        "query": {
            "match": {
                "title": q
            }
        }
    }

    res = es.search(index="products", body=es_query)
    return res