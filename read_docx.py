import zipfile
import re
import sys

def read_docx(path):
    try:
        with zipfile.ZipFile(path) as docx:
            xml_content = docx.read('word/document.xml').decode('utf-8')
            # Extract text using regex to remove xml tags
            text = re.sub('<[^<]+>', ' ', xml_content)
            # Remove extra spaces
            text = re.sub(r'\s+', ' ', text)
            with open('requirements.txt', 'w', encoding='utf-8') as f:
                f.write(text)
    except Exception as e:
        print(f"Error reading docx: {e}")

if __name__ == '__main__':
    read_docx(sys.argv[1])
