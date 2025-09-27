import numpy as np
from PIL import Image

def embed(image, data):
    if isinstance(data, dict):
        import json
        data = json.dumps(data)
    
    # Convert data to binary with length prefix
    binary_data = ''.join(format(ord(char), '08b') for char in data)
    length_prefix = format(len(binary_data), '032b')
    full_data = length_prefix + binary_data
    
    # Convert image to numpy array
    img_array = np.array(image)
    if len(img_array.shape) == 2:  # Grayscale
        img_array = np.expand_dims(img_array, axis=-1)
    
    # Flatten the image array
    flat = img_array.flatten()
    
    # Check capacity
    if len(full_data) > len(flat):
        raise ValueError("Image too small to embed this data")
    
    # Embed data in LSB
    for i in range(len(full_data)):
        flat[i] = (flat[i] & ~1) | int(full_data[i])
    
    # Reshape back to original dimensions
    processed_array = flat.reshape(img_array.shape)
    
    # Convert back to PIL Image
    if processed_array.shape[2] == 1:  # Grayscale
        return Image.fromarray(processed_array[:,:,0], mode='L')
    else:
        return Image.fromarray(processed_array)

def extract(image):
    # Convert image to numpy array
    img_array = np.array(image)
    if len(img_array.shape) == 2:  # Grayscale
        img_array = np.expand_dims(img_array, axis=-1)
    
    # Flatten the image array
    flat = img_array.flatten()
    
    # Extract length prefix (first 32 bits)
    length_bits = ''.join(str(bit & 1) for bit in flat[:32])
    data_length = int(length_bits, 2)
    
    # Extract the actual data
    data_bits = ''.join(str(bit & 1) for bit in flat[32:32+data_length])
    
    # Convert binary to string
    data = ''.join(chr(int(data_bits[i:i+8], 2)) for i in range(0, len(data_bits), 8))
    
    return data