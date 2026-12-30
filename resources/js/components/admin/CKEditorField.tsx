import { useEffect, useState } from 'react';

interface CKEditorFieldProps {
    value: string;
    onChange: (html: string) => void;
    placeholder?: string;
    id?: string;
}

class LaravelUploadAdapter {
    private loader: { file: Promise<File | null> };

    constructor(loader: { file: Promise<File | null> }) {
        this.loader = loader;
    }

    async upload(): Promise<{ default: string }> {
        const file = await this.loader.file;
        if (!file) {
            throw new Error('No file provided.');
        }

        const formData = new FormData();
        formData.append('upload', file);

        const csrf =
            document
                .querySelector('meta[name="csrf-token"]')
                ?.getAttribute('content') ?? '';

        const response = await fetch('/admin/blog/upload-image', {
            method: 'POST',
            headers: {
                'X-CSRF-TOKEN': csrf,
                Accept: 'application/json',
            },
            body: formData,
        });

        if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            throw new Error(err.message ?? 'Image upload failed.');
        }

        const data = (await response.json()) as { url: string };
        return { default: data.url };
    }

    abort(): void {}
}

export function CKEditorField({
    value,
    onChange,
    placeholder,
    id,
}: CKEditorFieldProps) {
    const [editorBundle, setEditorBundle] = useState<{
        CKEditor: React.ComponentType<any>;
        ClassicEditor: any;
        config: Record<string, unknown>;
    } | null>(null);

    useEffect(() => {
        let active = true;

        Promise.all([
            import('@ckeditor/ckeditor5-react'),
            import('ckeditor5'),
            import('ckeditor5/ckeditor5.css'),
        ]).then(([reactMod, ck]) => {
            if (!active) return;

            function UploadAdapterPlugin(editor: any) {
                editor.plugins.get('FileRepository').createUploadAdapter = (
                    loader: any,
                ) => new LaravelUploadAdapter(loader);
            }

            setEditorBundle({
                CKEditor: reactMod.CKEditor,
                ClassicEditor: ck.ClassicEditor,
                config: {
                    licenseKey: 'GPL',
                    plugins: [
                        ck.Essentials,
                        ck.Paragraph,
                        ck.Bold,
                        ck.Italic,
                        ck.Underline,
                        ck.Strikethrough,
                        ck.Code,
                        ck.Heading,
                        ck.Link,
                        ck.List,
                        ck.BlockQuote,
                        ck.CodeBlock,
                        ck.Table,
                        ck.TableToolbar,
                        ck.Indent,
                        ck.Alignment,
                        ck.HorizontalLine,
                        ck.Undo,
                        ck.Image,
                        ck.ImageToolbar,
                        ck.ImageCaption,
                        ck.ImageStyle,
                        ck.ImageResize,
                        ck.ImageUpload,
                        ck.MediaEmbed,
                        ck.RemoveFormat,
                    ],
                    extraPlugins: [UploadAdapterPlugin],
                    toolbar: [
                        'undo',
                        'redo',
                        '|',
                        'heading',
                        '|',
                        'bold',
                        'italic',
                        'underline',
                        'strikethrough',
                        'code',
                        'removeFormat',
                        '|',
                        'link',
                        'uploadImage',
                        'insertTable',
                        'blockQuote',
                        'codeBlock',
                        'mediaEmbed',
                        'horizontalRule',
                        '|',
                        'bulletedList',
                        'numberedList',
                        'outdent',
                        'indent',
                        'alignment',
                    ],
                    image: {
                        toolbar: [
                            'imageStyle:inline',
                            'imageStyle:block',
                            'imageStyle:side',
                            '|',
                            'toggleImageCaption',
                            'imageTextAlternative',
                        ],
                    },
                    table: {
                        contentToolbar: [
                            'tableColumn',
                            'tableRow',
                            'mergeTableCells',
                        ],
                    },
                    placeholder: placeholder ?? 'Write your article content...',
                },
            });
        });

        return () => {
            active = false;
        };
    }, [placeholder]);

    if (!editorBundle) {
        return (
            <textarea
                id={id}
                rows={10}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className="w-full rounded-md border border-zinc-200 p-3 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-900"
            />
        );
    }

    const { CKEditor, ClassicEditor, config } = editorBundle;

    return (
        <div className="ck-mono-wrapper rounded-md border border-zinc-200 dark:border-zinc-800">
            <CKEditor
                id={id}
                editor={ClassicEditor}
                config={config}
                data={value}
                onChange={(_event: unknown, editor: any) => {
                    onChange(editor.getData());
                }}
            />
        </div>
    );
}
