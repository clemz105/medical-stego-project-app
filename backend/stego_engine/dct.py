import numpy as np
import cv2
from PIL import Image

def embed(image, data):
    if isinstance(data, dict):
        import json
        data = json.dumps(data)
    
    # Convert image to OpenCV format (BGR)
    img = np.array(image)
    if img.shape[2] == 4:  # RGBA to RGB
        img = img[:,:,:3]
    
    # Convert data to binary
    binary_data = ''.join(format(ord(char), '08b') for char in data)
    length_prefix = format(len(binary_data), '032b')
    full_data = length_prefix + binary_data
    
    # Split into YCrCb channels
    ycrcb = cv2.cvtColor(img, cv2.COLOR_RGB2YCrCb)
    y_channel = ycrcb[:,:,0]
    
    # Process in 8x8 blocks
    data_index = 0
    for i in range(0, y_channel.shape[0], 8):
        for j in range(0, y_channel.shape[1], 8):
            if data_index >= len(full_data):
                break
            
            block = y_channel[i:i+8, j:j+8]
            dct_block = cv2.dct(np.float32(block))
            
            # Embed bit in mid-frequency coefficient
            if data_index < len(full_data):
                bit = int(full_data[data_index])
                dct_block[4,4] = (dct_block[4,4] // 1) * 1 + bit
                data_index += 1
            
            # Inverse DCT
            y_channel[i:i+8, j:j+8] = cv2.idct(dct_block)
    
    # Merge channels back
    ycrcb[:,:,0] = y_channel
    stego_img = cv2.cvtColor(ycrcb, cv2.COLOR_YCrCb2RGB)
    
    return Image.fromarray(stego_img)

def extract(image):
    img = np.array(image)
    if img.shape[2] == 4:  # RGBA to RGB
        img = img[:,:,:3]
    
    ycrcb = cv2.cvtColor(img, cv2.COLOR_RGB2YCrCb)
    y_channel = ycrcb[:,:,0]
    
    # Extract length prefix first
    length_bits = ''
    data_bits = ''
    
    # Extract length (32 bits)
    for i in range(0, y_channel.shape[0], 8):
        for j in range(0, y_channel.shape[1], 8):
            if len(length_bits) >= 32:
                break
            
            block = y_channel[i:i+8, j:j+8]
            dct_block = cv2.dct(np.float32(block))
            bit = int(round(dct_block[4,4] % 2))
            length_bits += str(bit)
    
    data_length = int(length_bits, 2)
    
    # Extract actual data
    extracted_bits = 0
    for i in range(0, y_channel.shape[0], 8):
        for j in range(0, y_channel.shape[1], 8):
            if extracted_bits >= data_length:
                break
            
            block = y_channel[i:i+8, j:j+8]
            dct_block = cv2.dct(np.float32(block))
            bit = int(round(dct_block[4,4] % 2))
            data_bits += str(bit)
            extracted_bits += 1
    
    # Convert binary to string
    data = ''.join(chr(int(data_bits[i:i+8], 2)) for i in range(0, len(data_bits), 8))
    
    return data