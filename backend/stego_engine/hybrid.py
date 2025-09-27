from .lsb import embed as lsb_embed, extract as lsb_extract
from .dct import embed as dct_embed, extract as dct_extract

def embed(image, data):
    # Split data into two parts
    if isinstance(data, dict):
        import json
        data = json.dumps(data)
    
    split_point = len(data) // 2
    part1 = data[:split_point]
    part2 = data[split_point:]
    
    # First embed with DCT
    dct_img = dct_embed(image, part1)
    
    # Then embed with LSB
    hybrid_img = lsb_embed(dct_img, part2)
    
    return hybrid_img

def extract(image):
    # First extract LSB part
    lsb_data = lsb_extract(image)
    
    # Then extract DCT part
    dct_data = dct_extract(image)
    
    return dct_data + lsb_data