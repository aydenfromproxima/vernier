import tensorflow as tf
from tensorflow.keras.applications import MobileNetV2
from tensorflow.keras.layers import Dense, GlobalAveragePooling2D, Dropout
from tensorflow.keras.models import Model
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras.callbacks import EarlyStopping, ReduceLROnPlateau
import os

# Create directories if they don't exist
os.makedirs('ml/saved_models', exist_ok=True)
os.makedirs('ml/datasets/objects', exist_ok=True)

print("🚀 Starting MobileNetV2 Fine-Tuning")
print("📁 Place your dataset in: ml/datasets/objects/")
print("   Each class should be in its own subfolder.")
print("   Example: ml/datasets/objects/book/, ml/datasets/objects/laptop/")
print()

# Load base model with ImageNet weights
base_model = MobileNetV2(
    weights='imagenet',
    include_top=False,
    input_shape=(224, 224, 3)
)

# Freeze the base model
base_model.trainable = False

# Add custom classification head
x = base_model.output
x = GlobalAveragePooling2D()(x)
x = Dense(128, activation='relu')(x)
x = Dropout(0.3)(x)
predictions = Dense(5, activation='softmax')(x)  # Change 5 to your number of classes

model = Model(inputs=base_model.input, outputs=predictions)

model.compile(
    optimizer='adam',
    loss='categorical_crossentropy',
    metrics=['accuracy']
)

# Data augmentation
train_datagen = ImageDataGenerator(
    rescale=1./255,
    rotation_range=30,
    width_shift_range=0.2,
    height_shift_range=0.2,
    shear_range=0.2,
    zoom_range=0.2,
    horizontal_flip=True,
    validation_split=0.2  # 20% for validation
)

# Load training data
train_generator = train_datagen.flow_from_directory(
    'ml/datasets/objects/',
    target_size=(224, 224),
    batch_size=32,
    class_mode='categorical',
    subset='training'
)

validation_generator = train_datagen.flow_from_directory(
    'ml/datasets/objects/',
    target_size=(224, 224),
    batch_size=32,
    class_mode='categorical',
    subset='validation'
)

print(f"\n✅ Found {train_generator.samples} training images")
print(f"✅ Found {validation_generator.samples} validation images")
print(f"📊 Classes: {list(train_generator.class_indices.keys())}")

# Callbacks
callbacks = [
    EarlyStopping(patience=10, restore_best_weights=True),
    ReduceLROnPlateau(factor=0.2, patience=5, min_lr=1e-6)
]

# Train the custom head
print("\n🔧 Training custom classification head...")
history = model.fit(
    train_generator,
    epochs=20,
    validation_data=validation_generator,
    callbacks=callbacks
)

# Unfreeze some layers for fine-tuning (optional, for higher accuracy)
base_model.trainable = True
for layer in base_model.layers[:100]:
    layer.trainable = False  # Keep early layers frozen

model.compile(
    optimizer=tf.keras.optimizers.Adam(learning_rate=1e-5),
    loss='categorical_crossentropy',
    metrics=['accuracy']
)

print("\n🔧 Fine-tuning entire model (slow, optional)...")
history_ft = model.fit(
    train_generator,
    epochs=10,
    validation_data=validation_generator,
    callbacks=callbacks
)

# Save the model
model.save('ml/saved_models/mobilenetv2_custom.h5')
print("\n✅ Model saved to: ml/saved_models/mobilenetv2_custom.h5")

# Save class labels
import json
with open('ml/saved_models/class_labels.json', 'w') as f:
    json.dump(train_generator.class_indices, f)
print("✅ Class labels saved to: ml/saved_models/class_labels.json")