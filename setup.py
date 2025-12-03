from setuptools import setup, find_packages

setup(
    name="ai-prompt-architect",
    version="1.2.0",
    packages=find_packages(),
    install_requires=[
        "flask>=3.0.0",
    ],
    include_package_data=True,
    package_data={
        'app': [
            'static/*',
            'templates/*'
        ]
    },
    author="Vineet Sharma",
    description="VSCode-like tree UI to build AI prompts with PrimeReact-style interface",
    keywords=["ai", "prompt", "tree", "file-explorer"],
    python_requires=">=3.8",
    entry_points={
        'console_scripts': [
            'ai-prompt-architect=run:main',
        ],
    },
)