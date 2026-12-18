import os
from langchain_aws import ChatBedrockConverse
from dotenv import load_dotenv

load_dotenv()


def get_llm(temp: float = 0.5):
    return ChatBedrockConverse(
        model=os.getenv('BEDROCK_MODEL_ID1'),
        region_name=os.getenv('AWS_DEFAULT_REGION'),
        credentials_profile_name='my-bedrock',
        temperature=temp
    )
